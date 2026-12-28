import type HeaderMenuItem from "@/types/HeaderMenuItem";
import type { ReactElement } from "react";
import type { Mock } from "vitest";

type TransactionFormHarness = Readonly<{
	render: () => ReactElement;
	renderHeader: () => HeaderMenuItem | null;
	renderHeaderSwitch: () => HeaderMenuItem | null;
	values: Map<number, unknown>;
	navigation: Readonly<{ goBack: Mock; setOptions: Mock }>;
}>;

export type { TransactionFormHarness as default };
