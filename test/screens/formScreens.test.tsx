import type AppButtonProps from "@/types/AppButtonProps";
import type AppDialogConfirmOptions from "@/types/AppDialogConfirmOptions";
import type NoticeProps from "@/types/NoticeProps";
import type SelectFieldProps from "@/types/SelectFieldProps";
import type SimpleEntityFormProps from "@/types/SimpleEntityFormProps";
import type TextFieldProps from "@/types/TextFieldProps";
import { isValidElement, type ReactElement } from "react";
import {
	afterEach,
	beforeEach,
	describe,
	expect,
	it,
	vi,
	type Mock,
} from "vitest";

const reactMocks = vi.hoisted(() => ({
	useEffect: vi.fn(),
	useState: vi.fn(),
}));

const serviceMocks = vi.hoisted(() => ({
	getBudget: vi.fn(),
	saveBudget: vi.fn(),
	getCategories: vi.fn(),
	getCategory: vi.fn(),
	saveCategory: vi.fn(),
	getSource: vi.fn(),
	createSource: vi.fn(),
	updateSourceName: vi.fn(),
	getTrip: vi.fn(),
	getTripTypes: vi.fn(),
	saveTripType: vi.fn(),
	getPlatforms: vi.fn(),
	savePlatform: vi.fn(),
	saveTrip: vi.fn(),
	getInvestment: vi.fn(),
	saveInvestment: vi.fn(),
	getInvestmentTypes: vi.fn(),
	saveInvestmentType: vi.fn(),
	deleteCard: vi.fn(),
	getCard: vi.fn(),
	saveCard: vi.fn(),
	deletePassword: vi.fn(),
	getPassword: vi.fn(),
	savePassword: vi.fn(),
}));

const hookMocks = vi.hoisted(() => ({
	refreshData: vi.fn(),
	confirm: vi.fn(),
}));

const databaseState = vi.hoisted(() => ({
	database: { id: "db" } as any,
}));

vi.mock("react", async (importOriginal) => {
	const actual = await importOriginal<typeof import("react")>();
	return {
		...actual,
		useEffect: reactMocks.useEffect,
		useState: reactMocks.useState,
	};
});

vi.mock("react-native", () => ({
	StyleSheet: { create: (styles: any) => styles },
	Switch: (props: any) => ({ type: "Switch", props }),
	View: (props: any) => ({ type: "View", props }),
}));

vi.mock("@/components/AppButton", () => ({
	default: (props: any) => ({ type: "AppButton", props }),
}));
vi.mock("@/components/CustomText", () => ({
	default: (props: any) => ({ type: "CustomText", props }),
}));
vi.mock("@/components/DateField", () => ({
	default: (props: any) => ({ type: "DateField", props }),
}));
vi.mock("@/components/GlassCard", () => ({
	default: (props: any) => ({ type: "GlassCard", props }),
}));
vi.mock("@/components/SimpleEntityForm", () => ({
	default: (props: unknown) => ({ type: "SimpleEntityForm", props }),
}));
vi.mock("@/components/Notice", () => ({
	default: (props: any) => ({ type: "Notice", props }),
}));
vi.mock("@/components/ScreenContainer", () => ({
	default: (props: any) => ({ type: "ScreenContainer", props }),
}));
vi.mock("@/components/SegmentedControl", () => ({
	default: (props: any) => ({ type: "SegmentedControl", props }),
}));
vi.mock("@/components/SelectField", () => ({
	default: (props: any) => ({ type: "SelectField", props }),
}));
vi.mock("@/components/TextField", () => ({
	default: (props: any) => ({ type: "TextField", props }),
}));

vi.mock("@/hooks/useDatabaseContext", () => ({
	default: () => ({
		database: databaseState.database,
		refreshData: hookMocks.refreshData,
	}),
}));
vi.mock("@/hooks/useAppDialog", () => ({
	default: () => ({ confirm: hookMocks.confirm }),
}));
vi.mock("@/services/budgetService", () => ({
	default: {
		getBudget: serviceMocks.getBudget,
		saveBudget: serviceMocks.saveBudget,
	},
}));
vi.mock("@/services/categoryService", () => ({
	default: {
		getCategories: serviceMocks.getCategories,
		getCategory: serviceMocks.getCategory,
		saveCategory: serviceMocks.saveCategory,
	},
}));
vi.mock("@/services/sourceService", () => ({
	default: {
		getSource: serviceMocks.getSource,
		createSource: serviceMocks.createSource,
		updateSourceName: serviceMocks.updateSourceName,
	},
}));
vi.mock("@/services/tripService", () => ({
	default: { getTrip: serviceMocks.getTrip, saveTrip: serviceMocks.saveTrip },
}));
vi.mock("@/services/tripTypeService", () => ({
	default: {
		getTripTypes: serviceMocks.getTripTypes,
		saveTripType: serviceMocks.saveTripType,
	},
}));
vi.mock("@/services/platformService", () => ({
	default: {
		getPlatforms: serviceMocks.getPlatforms,
		savePlatform: serviceMocks.savePlatform,
	},
}));
vi.mock("@/services/investmentService", () => ({
	default: {
		getInvestment: serviceMocks.getInvestment,
		saveInvestment: serviceMocks.saveInvestment,
	},
}));
vi.mock("@/services/investmentTypeService", () => ({
	default: {
		getInvestmentTypes: serviceMocks.getInvestmentTypes,
		saveInvestmentType: serviceMocks.saveInvestmentType,
	},
}));
vi.mock("@/services/cardService", () => ({
	default: {
		deleteCard: serviceMocks.deleteCard,
		getCard: serviceMocks.getCard,
		saveCard: serviceMocks.saveCard,
	},
}));
vi.mock("@/services/passwordService", () => ({
	default: {
		deletePassword: serviceMocks.deletePassword,
		getPassword: serviceMocks.getPassword,
		savePassword: serviceMocks.savePassword,
	},
}));

vi.mock("@/utils/error", () => ({
	default: (caughtError: unknown) =>
		caughtError instanceof Error ? caughtError.message : "Unknown error",
}));

import BudgetFormScreen from "@/screens/BudgetFormScreen";
import CategoryFormScreen from "@/screens/CategoryFormScreen";
import InvestmentFormScreen from "@/screens/InvestmentFormScreen";
import InvestmentTypesScreen from "@/screens/InvestmentTypesScreen";
import PlatformsScreen from "@/screens/PlatformsScreen";
import SourceFormScreen from "@/screens/SourceFormScreen";
import TripFormScreen from "@/screens/TripFormScreen";
import TripTypesScreen from "@/screens/TripTypesScreen";
import VaultFormScreen from "@/screens/VaultFormScreen";

const flush = async (): Promise<void> => {
	await Promise.resolve();
	await Promise.resolve();
};

const findByPredicate = (
	node: any,
	predicate: (candidate: any) => boolean,
	acc: any[] = [],
): any[] => {
	if (!node) return acc;
	if (Array.isArray(node)) {
		node.forEach((child) => findByPredicate(child, predicate, acc));
		return acc;
	}
	if (predicate(node)) acc.push(node);
	if (node.props) {
		Object.values(node.props).forEach((value) =>
			findByPredicate(value, predicate, acc),
		);
	}
	return acc;
};

describe("form screens", () => {
	beforeEach(() => {
		reactMocks.useEffect.mockReset();
		reactMocks.useState.mockReset();
		reactMocks.useEffect.mockImplementation((effect: () => void) => {
			effect();
		});
		reactMocks.useState.mockImplementation((initial: any) => [
			typeof initial === "function" ? initial() : initial,
			vi.fn(),
		]);

		Object.values(serviceMocks).forEach((mockFn) => mockFn.mockReset());
		Object.values(hookMocks).forEach((mockFn) => mockFn.mockReset());
		databaseState.database = { id: "db" };

		serviceMocks.getCategories.mockResolvedValue([
			{ id: "income", name: "Salary", isIncome: true },
			{ id: "expense", name: "Food", isIncome: false },
		]);
		serviceMocks.getBudget.mockResolvedValue({
			categoryId: "expense",
			amount: "500",
			period: "YEARLY",
		});
		serviceMocks.saveBudget.mockResolvedValue(undefined);
		serviceMocks.getPlatforms.mockResolvedValue([]);
		serviceMocks.getTripTypes.mockResolvedValue([]);

		serviceMocks.deleteCard.mockResolvedValue(undefined);
		serviceMocks.getCard.mockResolvedValue({
			name: "Visa",
			cardNumber: "1111",
			cardType: "CREDIT_CARD",
			expiry: "12/30",
			cvv: "111",
			pin: "0000",
			network: "VISA",
		});
		serviceMocks.saveCard.mockResolvedValue("card1");
		serviceMocks.deletePassword.mockResolvedValue(undefined);
		serviceMocks.getPassword.mockResolvedValue({
			title: "Github",
			username: "u",
			password: "p",
		});
		serviceMocks.savePassword.mockResolvedValue("pw1");
	});

	describe("finance forms", () => {
		it("loads relation options, changes selectors, and saves an untyped trip", async () => {
			const type = {
				id: "type",
				name: "Holiday",
				createdAt: 1,
				updatedAt: 1,
			};
			const setters = setStateValues({ 3: [type] });
			const tree = TripFormScreen({
				navigation: { goBack: vi.fn() },
				route: { params: undefined },
			} as any);
			const selector = findElement<SelectFieldProps>(
				tree,
				(props) => props.label === "Type",
			).props;
			expect(selector.options).toEqual([
				{ label: "Holiday", value: "type" },
			]);
			selector.onChange("type");
			expect(setters.get(2)).toHaveBeenCalledWith("type");
			findElement<AppButtonProps>(
				tree,
				(props) => props.label === "Save",
			).props.onPress();
			await vi.runAllTimersAsync();
			expect(serviceMocks.saveTrip).toHaveBeenCalledWith(
				{ id: "db" },
				undefined,
				"",
				null,
			);
			setStateValues({ 5: [type] });
			const investment = InvestmentFormScreen({
				navigation: { goBack: vi.fn() },
				route: { params: undefined },
			} as any);
			const platform = findElement<
				import("@/types/PlatformPickerProps").default
			>(
				investment,
				(props) => typeof props.onValueChange === "function",
			).props;
			platform.onValueChange("platform");
			platform.onValueChange(null);
			expect(
				findElement<SelectFieldProps>(
					investment,
					(props) => props.label === "Investment type",
				).props.options,
			).toEqual([{ label: "Holiday", value: "type" }]);
		});

		it("reports trip-type and platform load failures", async () => {
			serviceMocks.getTripTypes.mockRejectedValueOnce(
				new Error("types unavailable"),
			);
			const tripSetters = setStateValues({});
			TripFormScreen({
				navigation: { goBack: vi.fn() },
				route: { params: undefined },
			} as any);
			await flush();
			expect(tripSetters.get(5)).toHaveBeenCalledWith(
				"types unavailable",
			);
			serviceMocks.getPlatforms.mockRejectedValueOnce(
				new Error("platforms unavailable"),
			);
			const investmentSetters = setStateValues({});
			InvestmentFormScreen({
				navigation: { goBack: vi.fn() },
				route: { params: undefined },
			} as any);
			await flush();
			expect(investmentSetters.get(7)).toHaveBeenCalledWith(
				"platforms unavailable",
			);
		});
		const forms = [
			{
				name: "source",
				Screen: SourceFormScreen,
				load: "getSource",
				save: "createSource",
				savingIndex: 3,
				errorIndex: 4,
				values: { 2: "USD" },
			},
			{
				name: "category",
				Screen: CategoryFormScreen,
				load: "getCategory",
				save: "saveCategory",
				savingIndex: 5,
				errorIndex: 6,
				values: { 2: "INCOME", 3: "INCOME" },
			},
			{
				name: "trip",
				Screen: TripFormScreen,
				load: "getTrip",
				save: "saveTrip",
				savingIndex: 4,
				errorIndex: 5,
				values: { 2: "trip-type" },
			},
			{
				name: "investment",
				Screen: InvestmentFormScreen,
				load: "getInvestment",
				save: "saveInvestment",
				savingIndex: 6,
				errorIndex: 7,
				values: { 2: "platform", 4: "type" },
			},
		] as const;
		const entity = {
			name: "Existing",
			currencyCode: "USD",
			kind: "INCOME",
			isIncome: true,
			label: "Long term",
			investmentTypeId: "type",
		};
		const types = [
			{ id: "type", name: "Equity", createdAt: 1, updatedAt: 1 },
		];
		const findElement = <Props,>(
			tree: unknown,
			predicate: (props: Props) => boolean,
		): ReactElement<Props> => {
			const [element] = findByPredicate(
				tree,
				(node: unknown) =>
					isValidElement<Props>(node) && predicate(node.props),
			) as ReactElement<Props>[];
			if (!element) throw new Error("Expected form element");
			return element;
		};
		const setStateValues = (
			values: Record<number, unknown>,
		): Map<number, Mock<(value: unknown) => void>> => {
			let stateIndex = 0;
			const setters = new Map<number, Mock<(value: unknown) => void>>();
			reactMocks.useState.mockImplementation((initial: unknown) => {
				stateIndex += 1;
				const setter = vi.fn<(value: unknown) => void>();
				setters.set(stateIndex, setter);
				return [
					stateIndex in values
						? values[stateIndex]
						: typeof initial === "function"
							? (initial as () => unknown)()
							: initial,
					setter,
				];
			});
			return setters;
		};

		beforeEach(() => {
			vi.useFakeTimers();
			for (const form of forms) {
				serviceMocks[form.load].mockResolvedValue(entity);
				serviceMocks[form.save].mockResolvedValue("saved");
			}
			serviceMocks.updateSourceName.mockResolvedValue(undefined);
			serviceMocks.getInvestmentTypes.mockResolvedValue(types);
			serviceMocks.saveInvestmentType.mockResolvedValue("new-type");
		});
		afterEach(() => {
			vi.useRealTimers();
		});

		it.each(
			forms.flatMap((form) => [
				{ ...form, mode: "new", entityId: undefined },
				{ ...form, mode: "edit", entityId: "entity" },
			]),
		)(
			"loads and saves $mode $name forms before navigating back",
			async ({
				name,
				Screen,
				load,
				save,
				savingIndex,
				values,
				entityId,
			}) => {
				const setters = setStateValues({ 1: "Entered", ...values });
				const navigation = { goBack: vi.fn() };
				const tree = (Screen as (props: unknown) => ReactElement)({
					navigation,
					route: { params: entityId ? { entityId } : undefined },
				});
				await flush();
				if (entityId) {
					expect(serviceMocks[load]).toHaveBeenCalledWith(
						{ id: "db" },
						entityId,
					);
					expect(setters.get(1)).toHaveBeenCalledWith("Existing");
				} else expect(serviceMocks[load]).not.toHaveBeenCalled();
				if (name === "source")
					expect(
						findElement<
							Pick<TextFieldProps, "label" | "isEditable">
						>(tree, (props) => props.label === "Currency").props
							.isEditable,
					).toBe(!entityId);
				findElement<AppButtonProps>(
					tree,
					(props) => props.label === "Save",
				).props.onPress();
				await flush();
				expect(hookMocks.refreshData).toHaveBeenCalledOnce();
				expect(navigation.goBack).not.toHaveBeenCalled();
				await vi.runAllTimersAsync();
				expect(navigation.goBack).toHaveBeenCalledOnce();
				expect(setters.get(savingIndex)).toHaveBeenCalledWith(true);
				expect(setters.get(savingIndex)).toHaveBeenLastCalledWith(
					false,
				);
				const saveMock =
					name === "source" && entityId
						? serviceMocks.updateSourceName
						: serviceMocks[save];
				const argumentsByForm = {
					source: entityId
						? [entityId, "Entered"]
						: ["Entered", "USD"],
					category: [entityId, "Entered", "INCOME", false],
					trip: [entityId, "Entered", "trip-type"],
					investment: [entityId, "Entered", "type", "platform"],
				};
				expect(saveMock).toHaveBeenCalledWith(
					{ id: "db" },
					...argumentsByForm[name],
				);
			},
		);

		it.each(forms)(
			"reports $name load/save failures and leaves the form open",
			async ({
				name,
				Screen,
				load,
				save,
				savingIndex,
				errorIndex,
				values,
			}) => {
				const setters = setStateValues({
					...values,
					[errorIndex]: "visible error",
				});
				serviceMocks[load].mockRejectedValueOnce(
					new Error("load failed"),
				);
				const saveMock =
					name === "source"
						? serviceMocks.updateSourceName
						: serviceMocks[save];
				saveMock.mockRejectedValueOnce(new Error("save failed"));
				const navigation = { goBack: vi.fn() };
				const tree = (Screen as (props: unknown) => ReactElement)({
					navigation,
					route: { params: { entityId: "entity" } },
				});
				await flush();
				expect(setters.get(errorIndex)).toHaveBeenCalledWith(
					"load failed",
				);
				expect(
					findElement<Pick<NoticeProps, "message">>(
						tree,
						(props) => props.message === "visible error",
					),
				).toBeDefined();
				findElement<AppButtonProps>(
					tree,
					(props) => props.label === "Save",
				).props.onPress();
				await flush();
				expect(setters.get(errorIndex)).toHaveBeenLastCalledWith(
					"save failed",
				);
				expect(setters.get(savingIndex)).toHaveBeenLastCalledWith(
					false,
				);
				expect(hookMocks.refreshData).not.toHaveBeenCalled();
				expect(navigation.goBack).not.toHaveBeenCalled();
			},
		);

		it.each(forms)(
			"handles a missing $name record",
			async ({ name, Screen, load }) => {
				const setters = setStateValues({});
				serviceMocks[load].mockResolvedValueOnce(null);
				(Screen as (props: unknown) => ReactElement)({
					navigation: { goBack: vi.fn() },
					route: { params: { entityId: "missing" } },
				});
				await flush();
				if (name === "source" || name === "category")
					expect(setters.get(1)).not.toHaveBeenCalled();
				else expect(setters.get(1)).toHaveBeenCalledWith("");
			},
		);

		it.each([
			["INCOME", "EXPENSE"],
			["REFUND", "INCOME"],
		] as const)(
			"confirms category classification changes from %s to %s before saving",
			async (originalKind, nextKind) => {
				const setters = setStateValues({
					1: "Category",
					2: nextKind,
					3: originalKind,
				});
				const navigation = { goBack: vi.fn() };
				const tree = (
					CategoryFormScreen as (props: unknown) => ReactElement
				)({ navigation, route: { params: { entityId: "category" } } });
				await flush();
				findElement<AppButtonProps>(
					tree,
					(props) => props.label === "Save",
				).props.onPress();
				expect(serviceMocks.saveCategory).not.toHaveBeenCalled();
				expect(navigation.goBack).not.toHaveBeenCalled();
				const confirmation = hookMocks.confirm.mock
					.calls[0]?.[0] as Pick<
					AppDialogConfirmOptions,
					"title" | "onConfirm"
				>;
				expect(confirmation.title).toBe(
					"Change analysis classification?",
				);
				confirmation.onConfirm();
				await vi.runAllTimersAsync();
				expect(serviceMocks.saveCategory).toHaveBeenCalledWith(
					{ id: "db" },
					"category",
					"Category",
					nextKind,
					false,
				);
				expect(navigation.goBack).toHaveBeenCalledOnce();
				findElement<{
					onChange: (value: string) => void;
					options: readonly { value?: string }[];
				}>(
					tree,
					(props) =>
						Array.isArray(props.options) &&
						props.options.some(
							(option) => option?.value === "REFUND",
						),
				).props.onChange("EXPENSE");
				expect(setters.get(2)).toHaveBeenLastCalledWith("EXPENSE");
			},
		);

		it("renders and toggles the trip-agnostic switch on the category form", () => {
			const setters = setStateValues({ 4: true });
			const tree = (
				CategoryFormScreen as (props: unknown) => ReactElement
			)({
				navigation: { goBack: vi.fn() },
				route: { params: { entityId: "category" } },
			});
			const toggle = findElement<{
				accessibilityLabel?: string;
				onValueChange: (value: boolean) => void;
				thumbColor?: string;
				value: boolean;
			}>(tree, (props) => props.accessibilityLabel === "Trip agnostic");
			expect(toggle.props.value).toBe(true);
			expect(toggle.props.thumbColor).toBeTruthy();
			toggle.props.onValueChange(false);
			expect(setters.get(4)).toHaveBeenCalledWith(false);
		});

		it("uses selection-only investment relations and saves with no type", async () => {
			const setters = setStateValues({ 1: "Fund", 2: "", 4: "" });
			serviceMocks.getInvestment.mockResolvedValueOnce({
				name: "Fund",
				platformId: null,
				investmentTypeId: null,
			});
			const tree = (
				InvestmentFormScreen as (props: unknown) => ReactElement
			)({
				navigation: { goBack: vi.fn() },
				route: { params: { entityId: "fund" } },
			});
			await flush();
			expect(setters.get(2)).toHaveBeenCalledWith("");
			expect(setters.get(4)).toHaveBeenCalledWith("");
			expect(setters.get(5)).toHaveBeenCalledWith(types);
			const picker = findElement<SelectFieldProps>(
				tree,
				(props) => props.label === "Investment type",
			);
			picker.props.onChange("type");
			expect(setters.get(4)).toHaveBeenCalledWith("type");
			expect(serviceMocks.saveInvestmentType).not.toHaveBeenCalled();
			findElement<AppButtonProps>(
				tree,
				(props) => props.label === "Save",
			).props.onPress();
			await vi.runAllTimersAsync();
			expect(serviceMocks.saveInvestment).toHaveBeenCalledWith(
				{ id: "db" },
				"fund",
				"Fund",
				null,
				null,
			);
		});

		it.each([
			{
				Screen: TripTypesScreen,
				save: "saveTripType",
				kind: "TRIP_TYPE",
			},
			{
				Screen: PlatformsScreen,
				save: "savePlatform",
				kind: "PLATFORM",
			},
			{
				Screen: InvestmentTypesScreen,
				save: "saveInvestmentType",
				kind: "INVESTMENT_TYPE",
			},
		] as const)(
			"returns after $save succeeds, but stays on failure",
			async ({ Screen, save }) => {
				const navigation = { goBack: vi.fn(), popTo: vi.fn() };
				const tree = (Screen as (props: unknown) => ReactElement)({
					navigation,
					route: { params: undefined },
				});
				const form = findElement<SimpleEntityFormProps>(
					tree,
					(props) => typeof props.onSave === "function",
				);
				expect(form.props.initialName).toBeUndefined();
				serviceMocks[save].mockRejectedValueOnce(
					new Error("Save failed"),
				);
				await expect(form.props.onSave("Entered")).rejects.toThrow(
					"Save failed",
				);
				expect(navigation.goBack).not.toHaveBeenCalled();
				expect(hookMocks.refreshData).not.toHaveBeenCalled();
				serviceMocks[save].mockResolvedValueOnce("created-id");
				await form.props.onSave("Entered");
				expect(serviceMocks[save]).toHaveBeenLastCalledWith(
					{ id: "db" },
					undefined,
					"Entered",
				);
				expect(hookMocks.refreshData).toHaveBeenCalledOnce();
				expect(navigation.goBack).toHaveBeenCalledOnce();
				expect(navigation.popTo).not.toHaveBeenCalled();
			},
		);

		it.each([
			{
				Screen: TripTypesScreen,
				save: "saveTripType",
				kind: "TRIP_TYPE",
			},
			{
				Screen: PlatformsScreen,
				save: "savePlatform",
				kind: "PLATFORM",
			},
			{
				Screen: InvestmentTypesScreen,
				save: "saveInvestmentType",
				kind: "INVESTMENT_TYPE",
			},
		] as const)(
			"returns to relation details after $save updates an existing $kind",
			async ({ Screen, save, kind }) => {
				const navigation = { goBack: vi.fn(), popTo: vi.fn() };
				const tree = (Screen as (props: unknown) => ReactElement)({
					navigation,
					route: {
						params: { entityId: "entity", entityName: "Old" },
					},
				});
				const form = findElement<SimpleEntityFormProps>(
					tree,
					(props) => typeof props.onSave === "function",
				);
				expect(form.props.initialName).toBe("Old");
				await form.props.onSave("  Renamed  ");
				expect(serviceMocks[save]).toHaveBeenLastCalledWith(
					{ id: "db" },
					"entity",
					"  Renamed  ",
				);
				expect(hookMocks.refreshData).toHaveBeenCalledOnce();
				expect(navigation.goBack).not.toHaveBeenCalled();
				expect(navigation.popTo).toHaveBeenCalledWith(
					"RelationDetails",
					{
						kind,
						entityId: "entity",
						entityName: "Renamed",
					},
				);
			},
		);
	});

	it("executes VaultFormScreen branches for password and card", async () => {
		const navigation = { goBack: vi.fn() };
		hookMocks.confirm.mockImplementation(({ onConfirm }: any) => {
			onConfirm();
		});

		const passwordTree = VaultFormScreen({
			navigation,
			route: {
				key: "p",
				name: "VaultForm",
				params: { kind: "PASSWORD", entryId: "pw1" },
			},
		} as any);
		await flush();
		findByPredicate(
			passwordTree,
			(node) =>
				node?.props?.label === "Save entry" &&
				typeof node?.props?.onPress === "function",
		)[0]?.props?.onPress();
		await flush();
		findByPredicate(
			passwordTree,
			(node) =>
				node?.props?.label === "Delete entry" &&
				typeof node?.props?.onPress === "function",
		)[0]?.props?.onPress();
		await flush();

		const cardTree = VaultFormScreen({
			navigation,
			route: {
				key: "c",
				name: "VaultForm",
				params: { kind: "CARD", entryId: "card1" },
			},
		} as any);
		await flush();
		findByPredicate(
			cardTree,
			(node) =>
				node?.props?.label === "Save entry" &&
				typeof node?.props?.onPress === "function",
		)[0]?.props?.onPress();
		await flush();
		findByPredicate(
			cardTree,
			(node) =>
				node?.props?.label === "Delete entry" &&
				typeof node?.props?.onPress === "function",
		)[0]?.props?.onPress();
		await flush();

		expect(serviceMocks.getPassword).toHaveBeenCalledWith(
			{ id: "db" },
			"pw1",
		);
		expect(serviceMocks.savePassword).toHaveBeenCalled();
		expect(serviceMocks.deletePassword).toHaveBeenCalledWith(
			{ id: "db" },
			"pw1",
		);

		expect(serviceMocks.getCard).toHaveBeenCalledWith(
			{ id: "db" },
			"card1",
		);
		expect(serviceMocks.saveCard).toHaveBeenCalled();
		expect(serviceMocks.deleteCard).toHaveBeenCalledWith(
			{ id: "db" },
			"card1",
		);
	});

	it("masks card number and expiry inputs", async () => {
		const navigation = { goBack: vi.fn() };
		const setCardNumber = vi.fn();
		const setExpiry = vi.fn();
		let stateCall = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			stateCall += 1;
			if (stateCall === 4) return ["4111111111111111", setCardNumber];
			if (stateCall === 6) return ["", setExpiry];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});

		const cardTree = VaultFormScreen({
			navigation,
			route: {
				key: "vault-card-mask",
				name: "VaultForm",
				params: { kind: "CARD" },
			},
		} as any);

		const numberField = findByPredicate(
			cardTree,
			(node) =>
				node?.props?.label === "Card number" &&
				typeof node?.props?.onChangeText === "function",
		)[0];
		expect(numberField.props.value).toBe("4111 1111 1111 1111");
		numberField.props.onChangeText("4111 1111 1111");
		expect(setCardNumber).toHaveBeenCalledWith("411111111111");

		const expiryField = findByPredicate(
			cardTree,
			(node) =>
				node?.props?.label === "Expiry" &&
				typeof node?.props?.onChangeText === "function",
		)[0];
		expiryField.props.onChangeText("08");
		expect(setExpiry).toHaveBeenCalledWith("08/");
		expiryField.props.onChangeText("083");
		expect(setExpiry).toHaveBeenCalledWith("08/3");
		expiryField.props.onChangeText("0");
		expect(setExpiry).toHaveBeenCalledWith("0");

		stateCall = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			stateCall += 1;
			if (stateCall === 4) return ["341234567890123", vi.fn()];
			if (stateCall === 6) return ["08/", setExpiry];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});
		const amexTree = VaultFormScreen({
			navigation,
			route: {
				key: "vault-card-mask-amex",
				name: "VaultForm",
				params: { kind: "CARD" },
			},
		} as any);
		expect(
			findByPredicate(
				amexTree,
				(node) => node?.props?.label === "Card number",
			)[0].props.value,
		).toBe("3412 345678 90123");
		findByPredicate(
			amexTree,
			(node) =>
				node?.props?.label === "Expiry" &&
				typeof node?.props?.onChangeText === "function",
		)[0].props.onChangeText("08/");
		expect(setExpiry).toHaveBeenCalledWith("08/");

		stateCall = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			stateCall += 1;
			if (stateCall === 4) return ["41111111111111111", vi.fn()];
			if (stateCall === 6) return ["08/", setExpiry];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});
		const longTree = VaultFormScreen({
			navigation,
			route: {
				key: "vault-card-mask-long",
				name: "VaultForm",
				params: { kind: "CARD" },
			},
		} as any);
		expect(
			findByPredicate(
				longTree,
				(node) => node?.props?.label === "Card number",
			)[0].props.value,
		).toBe("4111 1111 1111 1111 1");
		findByPredicate(
			longTree,
			(node) =>
				node?.props?.label === "Expiry" &&
				typeof node?.props?.onChangeText === "function",
		)[0].props.onChangeText("08");
		expect(setExpiry).toHaveBeenCalledWith("08");

		stateCall = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			stateCall += 1;
			if (stateCall === 4) return ["4111", vi.fn()];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});
		const shortTree = VaultFormScreen({
			navigation,
			route: {
				key: "vault-card-mask-short",
				name: "VaultForm",
				params: { kind: "CARD" },
			},
		} as any);
		expect(
			findByPredicate(
				shortTree,
				(node) => node?.props?.label === "Card number",
			)[0].props.value,
		).toBe("4111");
	});

	it("hides expiry, cvv and pin fields for identity cards", async () => {
		const navigation = { goBack: vi.fn() };
		let call = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			call += 1;
			if (call === 5) return ["IDENTITY_CARD", vi.fn()];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});

		const cardTree = VaultFormScreen({
			navigation,
			route: {
				key: "cid",
				name: "VaultForm",
				params: { kind: "CARD" },
			},
		} as any);

		expect(
			findByPredicate(
				cardTree,
				(node) => node?.props?.label === "Expiry",
			),
		).toHaveLength(0);
		expect(
			findByPredicate(cardTree, (node) => node?.props?.label === "CVV"),
		).toHaveLength(0);
		expect(
			findByPredicate(cardTree, (node) => node?.props?.label === "PIN"),
		).toHaveLength(0);
		expect(
			findByPredicate(
				cardTree,
				(node) => node?.props?.label === "Network",
			),
		).toHaveLength(1);

		findByPredicate(
			cardTree,
			(node) =>
				node?.props?.label === "Save entry" &&
				typeof node?.props?.onPress === "function",
		)[0]?.props?.onPress();
		await flush();
		expect(serviceMocks.saveCard).toHaveBeenCalledWith(
			{ id: "db" },
			expect.objectContaining({
				cvv: "",
				expiry: "",
				pin: "",
			}),
		);
	});

	it("offers payment network options for payment cards", async () => {
		const navigation = { goBack: vi.fn() };
		const cardTree = VaultFormScreen({
			navigation,
			route: {
				key: "cid",
				name: "VaultForm",
				params: { kind: "CARD" },
			},
		} as any);

		const networkField = findByPredicate(
			cardTree,
			(node) =>
				node?.props?.label === "Network" &&
				Array.isArray(node?.props?.options),
		)[0];
		const values = networkField.props.options.map(
			(option: { value: string }) => option.value,
		);
		expect(values).toEqual(
			expect.arrayContaining(["Visa", "Mastercard", "RuPay"]),
		);
		expect(values).not.toContain("Aadhaar");
	});

	it("offers identity network options for identity cards", async () => {
		const navigation = { goBack: vi.fn() };
		let call = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			call += 1;
			if (call === 5) return ["IDENTITY_CARD", vi.fn()];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});

		const cardTree = VaultFormScreen({
			navigation,
			route: {
				key: "cid",
				name: "VaultForm",
				params: { kind: "CARD" },
			},
		} as any);

		const values = findByPredicate(
			cardTree,
			(node) => node?.props?.label === "Network",
		)[0].props.options.map((option: { value: string }) => option.value);
		expect(values).toEqual(
			expect.arrayContaining(["Aadhaar", "PAN Card", "Voter ID", "UAN"]),
		);
		expect(values).not.toContain("Visa");
	});

	it("keeps an unlisted stored network selectable", async () => {
		const navigation = { goBack: vi.fn() };
		let call = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			call += 1;
			if (call === 9) return ["FooBank", vi.fn()];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});

		const cardTree = VaultFormScreen({
			navigation,
			route: {
				key: "cid",
				name: "VaultForm",
				params: { kind: "CARD" },
			},
		} as any);

		const values = findByPredicate(
			cardTree,
			(node) => node?.props?.label === "Network",
		)[0].props.options.map((option: { value: string }) => option.value);
		expect(values).toContain("FooBank");
	});

	it("covers VaultFormScreen error and callback wrapper branches", async () => {
		const navigation = { goBack: vi.fn() };
		hookMocks.confirm.mockImplementation(({ onConfirm }: any) => {
			onConfirm();
		});

		serviceMocks.getCard.mockRejectedValueOnce(
			new Error("load card failed"),
		);
		serviceMocks.saveCard.mockRejectedValueOnce(
			new Error("save card failed"),
		);
		serviceMocks.deleteCard.mockRejectedValueOnce(
			new Error("delete card failed"),
		);

		const setError = vi.fn();
		let stateCall = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			stateCall += 1;
			if (stateCall === 11) return ["", setError];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});

		const cardTree = VaultFormScreen({
			navigation,
			route: {
				key: "vault-card-errors",
				name: "VaultForm",
				params: { kind: "CARD", entryId: "card1" },
			},
		} as any);
		await flush();
		await flush();

		expect(setError).toHaveBeenCalledWith("load card failed");

		findByPredicate(
			cardTree,
			(node) =>
				node?.props?.label === "Card type" &&
				typeof node?.props?.onChange === "function",
		)[0]?.props?.onChange("DEBIT_CARD");
		expect(
			findByPredicate(
				cardTree,
				(node) =>
					typeof node?.props?.onSend === "function" &&
					typeof node?.props?.onPick === "function" &&
					typeof node?.props?.onRemove === "function",
			),
		).toHaveLength(0);

		findByPredicate(
			cardTree,
			(node) =>
				node?.props?.label === "Save entry" &&
				typeof node?.props?.onPress === "function",
		)[0]?.props?.onPress();
		await flush();

		findByPredicate(
			cardTree,
			(node) =>
				node?.props?.label === "Delete entry" &&
				typeof node?.props?.onPress === "function",
		)[0]?.props?.onPress();
		await flush();
		expect(setError).toHaveBeenCalledWith("save card failed");
		expect(setError).toHaveBeenCalledWith("delete card failed");
	});

	it("covers VaultFormScreen new PASSWORD branches and error notice render", async () => {
		const navigation = { goBack: vi.fn() };
		const setTitle = vi.fn();

		let stateCall = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			stateCall += 1;
			if (stateCall === 1) return ["", setTitle];
			if (stateCall === 11) return ["render error", vi.fn()];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});

		const passwordTree = VaultFormScreen({
			navigation,
			route: {
				key: "vault-password-new",
				name: "VaultForm",
				params: { kind: "PASSWORD" },
			},
		} as any);
		await flush();

		findByPredicate(
			passwordTree,
			(node) =>
				node?.props?.label === "Title" &&
				typeof node?.props?.onChangeText === "function",
		)[0]?.props?.onChangeText("Github");

		findByPredicate(
			passwordTree,
			(node) =>
				node?.props?.label === "Save entry" &&
				typeof node?.props?.onPress === "function",
		)[0]?.props?.onPress();
		await flush();

		expect(setTitle).toHaveBeenCalledWith("Github");
		expect(serviceMocks.savePassword).toHaveBeenCalledWith(
			{ id: "db" },
			{
				id: undefined,
				title: "",
				username: "",
				password: "",
			},
		);
		expect(
			findByPredicate(
				passwordTree,
				(node) =>
					node?.props?.message === "render error" &&
					node?.props?.tone === "danger",
			),
		).not.toHaveLength(0);
		expect(
			findByPredicate(
				passwordTree,
				(node) =>
					typeof node?.props?.onSend === "function" &&
					typeof node?.props?.onPick === "function",
			),
		).toHaveLength(0);
		expect(
			findByPredicate(
				passwordTree,
				(node) => node?.props?.label === "Delete entry",
			),
		).toHaveLength(0);
	});

	it("covers VaultFormScreen existing-entry null load branches", async () => {
		const navigation = { goBack: vi.fn() };
		serviceMocks.getPassword.mockResolvedValueOnce(null);
		serviceMocks.getCard.mockResolvedValueOnce(null);

		const setTitle = vi.fn();
		let stateCall = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			stateCall += 1;
			if (stateCall === 1) return ["", setTitle];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});

		VaultFormScreen({
			navigation,
			route: {
				key: "vault-password-null",
				name: "VaultForm",
				params: { kind: "PASSWORD", entryId: "pw1" },
			},
		} as any);
		await flush();

		stateCall = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			stateCall += 1;
			if (stateCall === 1) return ["", setTitle];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});

		VaultFormScreen({
			navigation,
			route: {
				key: "vault-card-null",
				name: "VaultForm",
				params: { kind: "CARD", entryId: "card1" },
			},
		} as any);
		await flush();

		expect(setTitle).not.toHaveBeenCalled();
	});

	it("executes BudgetFormScreen load and save paths", async () => {
		const navigation = { goBack: vi.fn() };
		const tree = BudgetFormScreen({
			navigation,
			route: { key: "k", name: "BudgetForm", params: { budgetId: "b1" } },
		} as any);
		await flush();

		const saveNode = findByPredicate(
			tree,
			(node) =>
				node?.props?.label === "Save budget" &&
				typeof node?.props?.onPress === "function",
		)[0];
		saveNode?.props?.onPress();
		await flush();

		expect(serviceMocks.getCategories).toHaveBeenCalled();
		expect(serviceMocks.getBudget).toHaveBeenCalledWith({ id: "db" }, "b1");
		expect(serviceMocks.saveBudget).toHaveBeenCalled();
		expect(hookMocks.refreshData).toHaveBeenCalled();
		expect(navigation.goBack).toHaveBeenCalled();
	});

	it("covers BudgetFormScreen load and save error branches", async () => {
		const navigation = { goBack: vi.fn() };
		serviceMocks.getCategories.mockRejectedValueOnce(
			new Error("load failed"),
		);
		serviceMocks.saveBudget.mockRejectedValueOnce(new Error("save failed"));

		const tree = BudgetFormScreen({
			navigation,
			route: { key: "k-err", name: "BudgetForm", params: {} },
		} as any);
		await flush();

		const saveNode = findByPredicate(
			tree,
			(node) =>
				node?.props?.label === "Save budget" &&
				typeof node?.props?.onPress === "function",
		)[0];
		saveNode?.props?.onPress();
		await flush();

		expect(navigation.goBack).not.toHaveBeenCalled();
	});

	it("renders BudgetFormScreen error notice branch", async () => {
		let call = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			call += 1;
			if (call === 6) return ["boom", vi.fn()];
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});

		const tree = BudgetFormScreen({
			navigation: { goBack: vi.fn() },
			route: { key: "k-render", name: "BudgetForm", params: {} },
		} as any);
		await flush();

		expect(
			findByPredicate(tree, (node) => node?.props?.message === "boom"),
		).not.toHaveLength(0);
	});

	it("covers BudgetFormScreen category mapping and period toggle branches", async () => {
		const setPeriod = vi.fn();
		let call = 0;
		reactMocks.useState.mockImplementation((initial: any) => {
			call += 1;
			if (initial === "MONTHLY") return ["MONTHLY", setPeriod];
			if (call === 4) {
				return [
					[
						{ id: "expense", name: "Food", isIncome: false },
						{ id: "travel", name: "Travel", isIncome: false },
					],
					vi.fn(),
				];
			}
			return [
				typeof initial === "function" ? initial() : initial,
				vi.fn(),
			];
		});

		const tree = BudgetFormScreen({
			navigation: { goBack: vi.fn() },
			route: { key: "k-period", name: "BudgetForm", params: {} },
		} as any);
		await flush();

		const select = findByPredicate(
			tree,
			(node) => node?.props?.label === "Expense category",
		)[0];
		expect(select?.props?.options).toEqual(
			expect.arrayContaining([
				expect.objectContaining({ label: "Food", value: "expense" }),
				expect.objectContaining({ label: "Travel", value: "travel" }),
			]),
		);

		const segmented = findByPredicate(
			tree,
			(node) =>
				Array.isArray(node?.props?.options) &&
				node.props.options.some(
					(option: any) => option?.value === "MONTHLY",
				),
		)[0];
		expect(segmented).toBeTruthy();
		segmented?.props?.onChange("YEARLY");
		segmented?.props?.onChange("OTHER");
		expect(setPeriod).toHaveBeenCalledWith("YEARLY");
		expect(setPeriod).toHaveBeenCalledWith("MONTHLY");
	});
});
