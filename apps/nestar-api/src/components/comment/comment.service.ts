import { BadRequestException, Injectable, InternalServerErrorException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, ObjectId } from 'mongoose';
import { MemberService } from '../member/member.service';
import { PropertyService } from '../property/property.service';
import { BoardArticleService } from '../board-article/board-article.service';
import { CommentInput, CommentsInquiry } from '../../libs/dto/comment/comment.input';
import { Comment, Comments } from '../../libs/dto/comment/comment';
import { Direction, Message } from '../../libs/enums/common.enum';
import { CommentGroup, CommentStatus } from '../../libs/enums/comment.enum';
import { CommentUpdate } from '../../libs/dto/comment/comment.update';
import { T } from '../../libs/types/common';
import { lookupMember } from '../../libs/config';

@Injectable()
export class CommentService {
	constructor(
		@InjectModel('Comment') private readonly commentModel: Model<Comment>,
		private readonly memberService: MemberService,
		private readonly propertyService: PropertyService,
		private readonly boardArticleService: BoardArticleService,
	) {}

	public async createComment(memberId: ObjectId, input: CommentInput): Promise<Comment> {
		input.memberId = memberId;
		await this.checkCommentTarget(input);
		let result = null;

		try {
			result = await this.commentModel.create(input);
		} catch (err) {
			console.log('Error, Service-model:', err instanceof Error ? err.message : err);
			throw new BadRequestException(Message.CREATE_FAILED);
		}
		if (!result) throw new InternalServerErrorException(Message.CREATE_FAILED);

		await this.commentStatsEditor(result, 1);
		return result;
	}

	public async updateComment(memberId: ObjectId, input: CommentUpdate): Promise<Comment> {
		const { _id } = input;
		const result = await this.commentModel.findOneAndUpdate(
			{
				_id: _id,
				memberId: memberId,
				commentStatus: CommentStatus.ACTIVE,
			},
			input,
			{ new: true },
		);
		if (!result) throw new InternalServerErrorException(Message.UPDATE_FAILED);

		// Filter faqat ACTIVE commentni topadi, shuning uchun hisob faqat 1 marta kamayadi
		if (result.commentStatus === CommentStatus.DELETE) await this.commentStatsEditor(result, -1);
		return result;
	}

	public async getComments(memberId: ObjectId, input: CommentsInquiry): Promise<Comments> {
		const { commentRefId } = input.search;
		const match: T = { commentRefId: commentRefId, commentStatus: CommentStatus.ACTIVE };
		const sort: T = { [input?.sort ?? 'createdAt']: input?.direction ?? Direction.DESC };

		const result: Comments[] = await this.commentModel
			.aggregate([
				{ $match: match },
				{ $sort: sort },
				{
					$facet: {
						list: [
							{ $skip: (input.page - 1) * input.limit },
							{ $limit: input.limit },
							lookupMember,
							{ $unwind: '$memberData' },
						],
						metaCounter: [{ $count: 'total' }],
					},
				},
			])
			.exec();

		if (!result.length) throw new InternalServerErrorException(Message.NO_DATA_FOUND);

		return result[0];
	}

	/** ADMIN **/

	public async removeCommentByAdmin(input: ObjectId): Promise<Comment> {
		const result = await this.commentModel.findByIdAndDelete(input);
		if (!result) throw new InternalServerErrorException(Message.REMOVE_FAILED);

		// DELETE statusdagi comment uchun hisob avvalroq kamaytirilgan
		if (result.commentStatus === CommentStatus.ACTIVE) await this.commentStatsEditor(result, -1);
		return result;
	}

	// Target mavjud bo'lmasa, get metodlari NO_DATA_FOUND xatosini beradi
	private async checkCommentTarget(input: CommentInput): Promise<void> {
		const { commentGroup, commentRefId } = input;
		switch (commentGroup) {
			case CommentGroup.PROPERTY:
				await this.propertyService.getProperty(null, commentRefId);
				break;
			case CommentGroup.ARTICLE:
				await this.boardArticleService.getBoardArticle(null, commentRefId);
				break;
			case CommentGroup.MEMBER:
				await this.memberService.getMember(null, commentRefId);
				break;
		}
	}

	private async commentStatsEditor(comment: Comment, modifier: number): Promise<void> {
		const { commentGroup, commentRefId: _id } = comment;
		switch (commentGroup) {
			case CommentGroup.PROPERTY:
				await this.propertyService.propertyStatsEditor({ _id, targetKey: 'propertyComments', modifier });
				break;
			case CommentGroup.ARTICLE:
				await this.boardArticleService.boardArticleStatsEditor({ _id, targetKey: 'articleComments', modifier });
				break;
			case CommentGroup.MEMBER:
				await this.memberService.memberStatsEditor({ _id, targetKey: 'memberComments', modifier });
				break;
		}
	}
}
