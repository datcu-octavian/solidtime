<script setup lang="ts">
import { onMounted, onBeforeUnmount, ref, watch } from 'vue';
import { useQueryClient } from '@tanstack/vue-query';
import { api } from '@/packages/api/src';
import { getCurrentMembershipId, getCurrentOrganizationId } from '@/utils/useUser';
import { useCurrentTimeEntryStore } from '@/utils/useCurrentTimeEntry';
import { useProjectsQuery } from '@/utils/useProjectsQuery';
import { useTasksQuery } from '@/utils/useTasksQuery';
import { mountPomodoro } from './Pomodoro';

const emit = defineEmits<{ label: [value: string] }>();
defineExpose({ open: () => widget?.openTimer() });
const host = ref<HTMLElement>();
const { projects } = useProjectsQuery();
const { tasks } = useTasksQuery();
const timer = useCurrentTimeEntryStore();
const client = useQueryClient();
let widget: ReturnType<typeof mountPomodoro> | undefined;
const timestamp = (ms: number) => new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');

onMounted(() => {
    const organization = getCurrentOrganizationId();
    const member = getCurrentMembershipId();
    if (!organization || !member || !host.value) return;
    widget = mountPomodoro(host.value, {
        label: (value) => emit('label', value),
        key: organization + '.' + member,
        projects: () => projects.value.filter((p) => !p.is_archived),
        tasks: () => tasks.value.filter((t) => !t.is_done),
        busy: () => timer.isActive,
        async record(entry) {
            if (organization !== getCurrentOrganizationId() || member !== getCurrentMembershipId()) {
                throw new Error('Membership changed');
            }
            await api.createTimeEntry(
                {
                    member_id: member,
                    project_id: entry.project || null,
                    task_id: entry.task || null,
                    description: 'Pomodoro',
                    start: timestamp(entry.start),
                    end: timestamp(entry.end),
                    type: 'work',
                    billable: entry.billable,
                },
                { params: { organization } }
            );
            for (const key of ['timeEntries', 'goals', 'projects', 'tasks']) {
                void client.invalidateQueries({ queryKey: [key] });
            }
        },
    });
    if (new URLSearchParams(location.search).get('pomodoro') === '1') {
        widget.openTimer();
    }
});
watch([projects, tasks], () => widget?.refresh());
onBeforeUnmount(() => widget?.destroy());
</script>

<template>
    <div ref="host" class="text-text-primary"></div>
</template>
