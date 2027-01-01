import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { Member } from '../../libs/dto/member/member';
import { JwtService } from '@nestjs/jwt';
import { T } from '../../libs/types/common';
import { shapeIntoMongoObjectId } from '../../libs/config';
import { MemberStatus } from '../../libs/enums/member.enum';
import { Message } from '../../libs/enums/common.enum';

@Injectable()
export class AuthService {
	constructor(
		@InjectModel('Member') private readonly memberModel: Model<Member>,
		private jwtService: JwtService,
	) {}

	public async hashPassword(memberPassword: string): Promise<string> {
		const salt = await bcrypt.genSalt();
		return await bcrypt.hash(memberPassword, salt);
	}

	public async comparePasswords(password: string, hashedPassword: string): Promise<boolean> {
		return await bcrypt.compare(password, hashedPassword);
	}

	public async createToken(member: Member): Promise<string> {
		const source: T = (member as T)['_doc'] ?? member;
		const payload: T = {};

		Object.keys(source).forEach((key) => {
			payload[key] = source[key];
		});

		delete payload.memberPassword;
		console.log('payload: ', payload);

		return await this.jwtService.signAsync(payload);
	}

	public async verifyToken(token: string): Promise<Member> {
		let payload: T;
		try {
			payload = await this.jwtService.verifyAsync(token);
		} catch (err) {
			throw new UnauthorizedException(Message.NOT_AUTHENTICATED);
		}

		// Token 30 kun yashaydi, shuning uchun status va role har doim DB dan olinadi
		const member = await this.memberModel
			.findOne({ _id: shapeIntoMongoObjectId(payload._id) })
			.lean<Member>()
			.exec();
		if (!member || member.memberStatus === MemberStatus.DELETE) {
			throw new UnauthorizedException(Message.NOT_AUTHENTICATED);
		}
		if (member.memberStatus === MemberStatus.BLOCK) throw new UnauthorizedException(Message.BLOCKED_USER);

		return member;
	}
}
