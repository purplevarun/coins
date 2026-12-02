import type NotificationKind from "@/types/NotificationKind";

type NotificationRow = {
	body: string;
	created_at: number;
	dedupe_key: string;
	id: string;
	kind: NotificationKind;
	read_at: number | null;
	title: string;
};

export default NotificationRow;
