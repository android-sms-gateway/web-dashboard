<script lang="ts">
	import { onMount } from "svelte";
	import { SvelteSet } from "svelte/reactivity";
	import { listDevices, updateDevice, deleteDevice } from "#lib/api.ts";
	import { Button } from "#lib/components/ui/button/index.js";
	import { Badge } from "#lib/components/ui/badge/index.js";
	import { Skeleton } from "#lib/components/ui/skeleton/index.js";
	import {
		Table,
		Thead,
		Tbody,
		Tr,
		Th,
		Td,
	} from "#lib/components/ui/table/index.js";
	import Dialog from "#lib/components/ui/dialog/dialog.svelte";
	import { toast } from "svelte-sonner";
	import { DeviceState, type Device } from "#lib/types.ts";

	let devices = $state<Device[]>([]);
	let loading = $state(true);
	let error = $state("");
	onMount(load);

	async function load() {
		loading = true;
		error = "";
		try {
			devices = await listDevices();
		} catch {
			error = "Failed to load devices";
		} finally {
			loading = false;
		}
	}

	type EncryptionType = "e2e" | "none";

	function encryptionType(d: Device): EncryptionType {
		return d.publicKey ? "e2e" : "none";
	}

	let deleting = $state<string | null>(null);
	let confirmDelete = $state<string | null>(null);
	const updating = new SvelteSet<string>();

	async function handleToggle(device: Device) {
		if (updating.has(device.id)) return;
		const state =
			device.state === DeviceState.Active
				? DeviceState.Disabled
				: DeviceState.Active;
		updating.add(device.id);
		try {
			await updateDevice(device.id, state);
			devices = devices.map((d) =>
				d.id === device.id ? { ...d, state } : d,
			);
		} catch {
			toast.error(
				`Failed to ${state === DeviceState.Disabled ? "disable" : "enable"} device`,
			);
		} finally {
			updating.delete(device.id);
		}
	}

	async function handleDelete() {
		if (!confirmDelete) return;
		const id = confirmDelete;
		deleting = id;
		confirmDelete = null;
		try {
			await deleteDevice(id);
			devices = devices.filter((d) => d.id !== id);
		} catch {
			toast.error("Failed to delete device");
		} finally {
			deleting = null;
		}
	}

	function timeAgo(iso: string): string {
		const ts = new Date(iso).getTime();
		if (!Number.isFinite(ts)) return "unknown";
		const diff = Date.now() - ts;
		const minutes = Math.floor(diff / 60000);
		if (minutes < 1) return "just now";
		if (minutes < 60) return `${minutes}m ago`;
		const hours = Math.floor(minutes / 60);
		if (hours < 24) return `${hours}h ago`;
		const days = Math.floor(hours / 24);
		return `${days}d ago`;
	}
</script>

<div class="space-y-4">
	<h1 class="text-2xl font-bold tracking-tight">Devices</h1>

	{#if loading}
		<div class="space-y-2">
			<Skeleton class="h-10 w-full rounded-lg" />
			<Skeleton class="h-10 w-full rounded-lg" />
			<Skeleton class="h-10 w-full rounded-lg" />
		</div>
	{:else if error}
		<div class="rounded-lg border p-6 text-center">
			<p class="text-destructive">{error}</p>
			<Button variant="outline" class="mt-2" onclick={load}>Retry</Button>
		</div>
	{:else if devices.length === 0}
		<div class="rounded-lg border p-12 text-center">
			<p class="text-lg font-medium">No devices registered</p>
			<p class="mt-1 text-sm text-muted-foreground">
				Register a device on the SMS Gateway app to get started.
			</p>
		</div>
	{:else}
		<p class="text-sm text-muted-foreground">
			{devices.length} device{devices.length !== 1 ? "s" : ""}
		</p>

		<Table>
			<Thead>
				<Tr>
					<Th>Name</Th>
					<Th>ID</Th>
					<Th>Status</Th>
					<Th>State</Th>
					<Th>Encryption</Th>
					<Th>Last Seen</Th>
					<Th></Th>
				</Tr>
			</Thead>
			<Tbody>
				{#each devices as d (d.id)}
					<Tr>
						<Td class="font-medium">{d.name || "(unnamed)"}</Td>
						<Td class="font-mono text-xs text-muted-foreground">
							{d.id}
						</Td>
						<Td>
							{#if d.isOnline}
								<Badge variant="default">Online</Badge>
							{:else}
								<Badge variant="outline">Offline</Badge>
							{/if}
						</Td>
						<Td>
							{#if d.state === DeviceState.Active}
								<Badge variant="default">Active</Badge>
							{:else}
								<Badge variant="secondary">Disabled</Badge>
							{/if}
						</Td>
						<Td>
							{#if encryptionType(d) === "e2e"}
								<span
									class="inline-flex items-center gap-1.5"
									title="End-to-end encryption enabled"
								>
									<span
										class="inline-block h-2 w-2 rounded-full bg-emerald-500"
										aria-hidden="true"
									></span>
									<Badge variant="secondary">E2E</Badge>
									{#if d.keyVersion != null}
										<span
											class="font-mono text-xs text-muted-foreground"
										>
											v{d.keyVersion}
										</span>
									{/if}
								</span>
							{:else}
								<Badge variant="outline">None</Badge>
							{/if}
						</Td>
						<Td class="whitespace-nowrap text-muted-foreground">
							{timeAgo(d.lastSeen)}
						</Td>
						<Td>
							<div class="flex gap-2">
								<Button
									variant="outline"
									size="sm"
									onclick={() => handleToggle(d)}
									disabled={updating.has(d.id) ||
										deleting === d.id}
								>
									{updating.has(d.id)
										? "..."
										: d.state === DeviceState.Active
											? "Disable"
											: "Enable"}
								</Button>
								<Button
									variant="destructive"
									size="sm"
									onclick={() => (confirmDelete = d.id)}
									disabled={deleting === d.id ||
										updating.has(d.id)}
								>
									{deleting === d.id ? "..." : "Delete"}
								</Button>
							</div>
						</Td>
					</Tr>
				{/each}
			</Tbody>
		</Table>
	{/if}
</div>

<Dialog
	open={confirmDelete !== null}
	title="Delete Device"
	message="Are you sure you want to delete this device? This action cannot be undone."
	confirmLabel="Delete"
	variant="destructive"
	onConfirm={handleDelete}
	onCancel={() => (confirmDelete = null)}
/>
