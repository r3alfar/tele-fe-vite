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
          <!-- Customer/Faskes Selector - Shows when user has multiple customers -->
          <NSelect
            v-if="clientOptions.length > 0"
            v-model:value="selectedClient"
            :options="clientOptions"
            style="min-width: 220px;"
            placeholder="Select Faskes"
            :consistent-menu-width="false"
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
import { ref, computed, watch, onMounted } from 'vue'
import {
  NLayoutHeader,
  NBreadcrumb,
  NBreadcrumbItem,
  NSpace,
  NSelect,
  NBadge,
  NButton,
  NIcon,
  useMessage,
  useDialog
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
const dialog = useDialog()
const authStore = useAuthStore()

// Get current customer from localStorage
const getCurrentCustomer = () => {
  try {
    const userData = JSON.parse(localStorage.getItem('userData') || '{}')
    return userData.data?.last_selected_customer || userData.currentCustomer || null
  } catch {
    return null
  }
}

const selectedClient = ref<string | null>(getCurrentCustomer())

const clientOptions = computed(() =>
  authStore.accessibleClients.map(client => ({
    label: client.name,
    value: client.id
  }))
)

const handleNotificationClick = () => {
  message.info('Notification panel coming soon')
}

// Handle customer change
const handleCustomerChange = async (customerId: string | null) => {
  if (!customerId || customerId === getCurrentCustomer()) {
    return
  }

  dialog.warning({
    title: 'Switch Customer',
    content: 'Switching customer will reload the page. Are you sure?',
    positiveText: 'Yes, Switch',
    negativeText: 'Cancel',
    onPositiveClick: async () => {
      const result = await authStore.changeCustomer(customerId)
      if (result.success) {
        message.success('Customer switched successfully')
        // Reload to refresh all data
        setTimeout(() => {
          window.location.reload()
        }, 500)
      } else {
        message.error(result.error || 'Failed to switch customer')
        // Revert selection
        selectedClient.value = getCurrentCustomer()
      }
    },
    onNegativeClick: () => {
      // Revert selection
      selectedClient.value = getCurrentCustomer()
    }
  })
}

// Load customers on mount
onMounted(async () => {
  await authStore.fetchCustomers()
  // Set selected client from current customer
  selectedClient.value = getCurrentCustomer()
})

// Watch for client changes
watch(selectedClient, (newValue) => {
  if (newValue) {
    handleCustomerChange(newValue)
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