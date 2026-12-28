import { useEffect, useState, type ReactNode } from "react";
import { AppState, StyleSheet, View } from "react-native";

import Notice from "@/components/Notice";
import MESSAGES from "@/constants/messageConstants";
import { vacuumDatabase } from "@/database/initializeDatabase";
import DatabaseContext from "@/providers/DatabaseContext";
import recurringService from "@/services/recurringService";
import type DatabaseContextValue from "@/types/DatabaseContextValue";
import type DatabaseProviderProps from "@/types/DatabaseProviderProps";

const DatabaseProvider = ({
	children,
	database,
}: DatabaseProviderProps): ReactNode => {
	const [dataVersion, setDataVersion] = useState(0);
	const [notice, setNotice] = useState("");

	useEffect(() => {
		const runRecurring = (): void => {
			void recurringService
				.runDueRecurring(database)
				.then((count) => {
					if (count > 0) {
						setNotice(
							`${MESSAGES.RECURRING.ADDED_PREFIX} ${count} ${MESSAGES.RECURRING.ADDED_SUFFIX}`,
						);
						setDataVersion((currentVersion) => currentVersion + 1);
					}
				})
				.catch((error: unknown) => {
					console.warn("Recurring transaction check failed.", error);
				});
		};
		const runVacuum = (): void => {
			void vacuumDatabase(database).catch((error: unknown) => {
				console.warn("Database compaction failed.", error);
			});
		};
		runVacuum();
		runRecurring();
		const subscription = AppState.addEventListener("change", (state) => {
			if (state === "active") {
				runVacuum();
				runRecurring();
			}
		});
		return () => subscription.remove();
	}, [database]);

	useEffect(() => {
		if (!notice) return;
		const timer = setTimeout(() => setNotice(""), 4000);
		return () => clearTimeout(timer);
	}, [notice]);

	const refreshData = (): void => {
		setDataVersion((currentVersion) => currentVersion + 1);
	};

	const value: DatabaseContextValue = {
		database,
		dataVersion,
		refreshData,
	};

	return (
		<DatabaseContext.Provider value={value}>
			{children}
			{notice ? (
				<View pointerEvents="none" style={styles.toast}>
					<Notice message={notice} />
				</View>
			) : null}
		</DatabaseContext.Provider>
	);
};

const styles = StyleSheet.create({
	toast: {
		bottom: 24,
		left: 16,
		position: "absolute",
		right: 16,
	},
});

export default DatabaseProvider;
