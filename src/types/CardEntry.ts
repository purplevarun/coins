import type CardType from "@/types/CardType";

type CardEntry = Readonly<{
	id: string;
	name: string;
	cardType: CardType;
	cardNumber: string;
	expiry: string;
	cvv: string;
	pin: string;
	network: string;
	holderName: string;
	fatherName: string;
	dob: string;
	gender: string;
	createdAt: number;
	updatedAt: number;
}>;

export type { CardEntry as default };
