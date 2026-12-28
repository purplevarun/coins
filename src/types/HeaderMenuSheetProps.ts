import type HeaderMenuItem from "@/types/HeaderMenuItem";

type HeaderMenuSheetProps = Readonly<{
	items: readonly HeaderMenuItem[];
	onClose: () => void;
}>;

export type { HeaderMenuSheetProps as default };
