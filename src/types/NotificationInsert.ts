import type NotificationKind from "@/types/NotificationKind";

type NotificationInsert = {
	body: string;
	createdAt: number;
	dedupeKey: string;
	id: string;
	kind: NotificationKind;
	title: string;
};

export default NotificationInsert;
