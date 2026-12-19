import { registerEnumType } from '@nestjs/graphql';

export enum PropertyType {
	APARTMENT = 'APARTMENT',
	VILLA = 'VILLA',
	HOUSE = 'HOUSE',
}

registerEnumType(PropertyType, {
	name: 'PropertyType',
});

export enum PropertyStatus {
	ACTIVE = 'ACTIVE',
	SOLD = 'SOLD',
	DELETE = 'DELETE',
}

registerEnumType(PropertyStatus, {
	name: 'PropertyStatus',
});

export enum PropertyLocation {
	TASHKENT = 'TASHKENT',
	SAMARKAND = 'SAMARKAND',
	BUKHARA = 'BUKHARA',
	ANDIJAN = 'ANDIJAN',
	NAMANGAN = 'NAMANGAN',
	FERGANA = 'FERGANA',
	NAVOI = 'NAVOI',
	JIZZAKH = 'JIZZAKH',
	GULISTAN = 'GULISTAN',
	KARSHI = 'KARSHI',
	TERMEZ = 'TERMEZ',
	URGENCH = 'URGENCH',
	NUKUS = 'NUKUS',
}

registerEnumType(PropertyLocation, {
	name: 'PropertyLocation',
});
