<template>
  <NLayoutHeader bordered class="header">
    <div class="header-content">
      <div class="header-left">
        <NBreadcrumb>
          <NBreadcrumbItem v-for="item in breadcrumbs" :key="item.key">
            {{ item.label }}
          </NBreadcrumbItem>
        </NBreadcrumb>
      </div>

      <div class="header-right">
        <NSpace>
          <!-- Client Selector for Admin Users -->
          <NSelect
            v-if="authStore.hasMultiClientAccess"
            v-model:value="selectedClient"
            :options="clientOptions"
            style="width: 200px;"
            placeholder="Select Client"
          />

          <!-- Notifications -->
          <NBadge :value="notificationCount" type="warning">
            <NButton text @click="handleNotificationClick">
              <NIcon size="20">
                <Bell />
              </NIcon>
            </NButton>
          </NBadge>

          <!-- Additional header actions slot -->
          <slot name="actions" />
        </NSpace>
      </div>
    </div>
  </NLayoutHeader>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  NLayoutHeader,
  NBreadcrumb,
  NBreadcrumbItem,
  NSpace,
  NSelect,
  NBadge,
  NButton,
  NIcon,
  useMessage
} from 'naive-ui'
import { Bell } from '@vicons/tabler'
import { useAuthStore } from '@/stores/auth'

interface BreadcrumbItem {
  key: string
  label: string
}

interface Props {
  breadcrumbs?: BreadcrumbItem[]
  notificationCount?: number
}

const props = withDefaults(defineProps<Props>(), {
  breadcrumbs: () => [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'overview', label: 'Overview' }
  ],
  notificationCount: 3
})

const message = useMessage()
const authStore = useAuthStore()

const selectedClient = ref(authStore.accessibleClients[0]?.id || null)

const clientOptions = computed(() =>
  authStore.accessibleClients.map(client => ({
    label: client.name,
    value: client.id
  }))
)

const handleNotificationClick = () => {
  message.info('Notification panel coming soon')
}

// Emit client change for parent component to handle
const emit = defineEmits<{
  clientChange: [clientId: string]
}>()

// Watch for client changes and emit
watch(() => selectedClient.value, (newValue) => {
  if (newValue) {
    emit('clientChange', newValue)
  }
})
</script>

<style scoped>
.header {
  height: 64px;
  display: flex;
  align-items: center;
}

.header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  padding: 0 24px;
}
</style>