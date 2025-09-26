<template>
  <NLayoutSider
    bordered
    collapse-mode="width"
    :collapsed-width="64"
    :width="240"
    :collapsed="collapsed"
    show-trigger
    @collapse="collapsed = true"
    @expand="collapsed = false"
  >
    <div class="logo-container">
      <div class="logo" :class="{ collapsed }">
        <NIcon size="28" color="#1890ff">
          <Heart />
        </NIcon>
        <span v-show="!collapsed" class="logo-text">TeleMed</span>
      </div>
    </div>

    <NMenu
      :collapsed="collapsed"
      :collapsed-width="64"
      :collapsed-icon-size="22"
      :options="menuOptions"
      v-model:value="selectedKey"
      @update:value="handleMenuSelect"
    />

    <div class="user-section" :class="{ collapsed }">
      <NDropdown :options="userDropdownOptions" @select="handleUserAction">
        <div class="user-info">
          <NAvatar size="small" :style="{ backgroundColor: getUserAvatarColor() }">
            {{ getUserInitials() }}
          </NAvatar>
          <div v-show="!collapsed" class="user-details">
            <NText strong style="font-size: 14px;">{{ authStore.user?.name }}</NText>
            <NText depth="3" style="font-size: 12px;">{{ authStore.user?.role }}</NText>
          </div>
        </div>
      </NDropdown>
    </div>
  </NLayoutSider>
</template>

<script setup lang="ts">
import { ref, computed, h, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useMessage } from 'naive-ui'
import {
  NLayoutSider,
  NMenu,
  NIcon,
  NDropdown,
  NAvatar,
  NText
} from 'naive-ui'
import {
  Heart,
  Dashboard,
  Users,
  FileText,
  Settings,
  Logout,
  User
} from '@vicons/tabler'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const route = useRoute()
const message = useMessage()
const authStore = useAuthStore()

const collapsed = ref(false)
const selectedKey = ref('dashboard')

const menuOptions = computed(() => [
  {
    label: 'Dashboard',
    key: 'dashboard',
    icon: () => h(Dashboard)
  },
  {
    label: 'Patient Monitoring',
    key: 'monitoring',
    icon: () => h(Heart)
  },
  {
    label: 'Healthcare Management',
    key: 'healthcare',
    icon: () => h(Users)
  },
  {
    label: 'Medical Records',
    key: 'emr',
    icon: () => h(FileText)
  },
  ...(authStore.canAccessManagement ? [{
    label: 'Management',
    key: 'management',
    icon: () => h(Settings),
    children: [
      ...(authStore.permissions.includes('MANAGE_DEVICES') ? [{
        label: 'Device Management',
        key: 'device-management'
      }] : []),
      ...(authStore.permissions.includes('MANAGE_USERS') ? [{
        label: 'User Management',
        key: 'user-management'
      }] : []),
      ...(authStore.permissions.includes('MANAGE_FASKES') ? [{
        label: 'Faskes Management',
        key: 'faskes-management'
      }] : []),
      ...(authStore.canManageWebhooks ? [{
        label: 'Webhook Management',
        key: 'webhook-management'
      }] : [])
    ]
  }] : [])
])

const userDropdownOptions = [
  {
    label: 'Profile',
    key: 'profile',
    icon: () => h(User)
  },
  {
    type: 'divider',
    key: 'd1'
  },
  {
    label: 'Logout',
    key: 'logout',
    icon: () => h(Logout)
  }
]

const getUserInitials = () => {
  const name = authStore.user?.name || ''
  return name.split(' ').map(n => n[0]).join('').toUpperCase()
}

const getUserAvatarColor = () => {
  const colors = ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1']
  const index = (authStore.user?.id || '').length % colors.length
  return colors[index]
}

const handleUserAction = (key: string) => {
  if (key === 'logout') {
    authStore.logout()
    message.success('Logged out successfully')
    router.push('/login')
  } else if (key === 'profile') {
    message.info('Profile management coming soon')
  }
}

const handleMenuSelect = (key: string) => {
  selectedKey.value = key

  switch (key) {
    case 'dashboard':
      router.push('/dashboard')
      break
    case 'monitoring':
      router.push('/monitoring')
      break
    case 'healthcare':
      message.info('Healthcare management coming soon')
      break
    case 'emr':
      router.push('/emr')
      break
    default:
      if (key.includes('-')) {
        message.info(`${key.replace('-', ' ')} coming soon`)
      }
  }
}

// Update selected key based on current route
const updateSelectedKey = () => {
  const path = route.path
  if (path === '/dashboard') {
    selectedKey.value = 'dashboard'
  } else if (path === '/monitoring') {
    selectedKey.value = 'monitoring'
  } else if (path.startsWith('/healthcare')) {
    selectedKey.value = 'healthcare'
  } else if (path.startsWith('/emr')) {
    selectedKey.value = 'emr'
  }
}

// Watch route changes
watch(() => route.path, updateSelectedKey, { immediate: true })

onMounted(() => {
  updateSelectedKey()
})

// Expose collapsed state for parent component
defineExpose({
  collapsed
})
</script>

<style scoped>
.logo-container {
  padding: 16px;
  border-bottom: 1px solid #f0f0f0;
}

.logo {
  display: flex;
  align-items: center;
  gap: 12px;
  transition: all 0.3s;
}

.logo.collapsed {
  justify-content: center;
}

.logo-text {
  font-size: 18px;
  font-weight: 600;
  color: #1a1a1a;
}

.user-section {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 16px;
  border-top: 1px solid #f0f0f0;
}

.user-section.collapsed {
  padding: 16px 20px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
  padding: 8px;
  border-radius: 8px;
  transition: background-color 0.2s;
}

.user-info:hover {
  background-color: #f5f5f5;
}

.user-details {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
</style>