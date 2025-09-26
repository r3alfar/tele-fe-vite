<template>
  <div class="fullscreen-view dashboard-container">
    <NLayout has-sider class="dashboard-layout">
      <NavigationSidebar ref="navigationRef" />

      <NLayout>
        <AppHeader
          :breadcrumbs="breadcrumbs"
          :notification-count="3"
          @client-change="handleClientChange"
        />

        <NLayoutContent content-style="padding: 24px;">
        <div class="dashboard-content">
          <!-- Welcome Section -->
          <NCard class="welcome-card">
            <div class="welcome-content">
              <div class="welcome-text">
                <h2>Welcome back, {{ authStore.user?.name }}!</h2>
                <p>Here's what's happening with your healthcare platform today.</p>
              </div>
              <div class="welcome-stats">
                <NStatistic label="Active Patients" :value="127" />
                <NStatistic label="Online Devices" :value="15" />
                <NStatistic label="Alerts Today" :value="3" />
              </div>
            </div>
          </NCard>

          <!-- Quick Stats -->
          <NGrid :cols="4" :x-gap="16" :y-gap="16" class="stats-grid">
            <NGi>
              <NCard>
                <NStatistic label="Total Patients">
                  <NNumberAnimation :from="0" :to="1247" />
                  <template #suffix>
                    <NIcon color="#18a058">
                      <TrendingUp />
                    </NIcon>
                  </template>
                </NStatistic>
              </NCard>
            </NGi>

            <NGi>
              <NCard>
                <NStatistic label="Active Monitoring">
                  <NNumberAnimation :from="0" :to="89" />
                  <template #suffix>
                    <NIcon color="#2080f0">
                      <Activity />
                    </NIcon>
                  </template>
                </NStatistic>
              </NCard>
            </NGi>

            <NGi>
              <NCard>
                <NStatistic label="Connected Devices">
                  <NNumberAnimation :from="0" :to="156" />
                  <template #suffix>
                    <NIcon color="#f0a020">
                      <DeviceDesktop />
                    </NIcon>
                  </template>
                </NStatistic>
              </NCard>
            </NGi>

            <NGi>
              <NCard>
                <NStatistic label="System Health">
                  <template #default>
                    <div style="display: flex; align-items: center; gap: 8px;">
                      <span style="font-size: 24px; font-weight: 600;">98.5%</span>
                      <NTag type="success" size="small">Excellent</NTag>
                    </div>
                  </template>
                </NStatistic>
              </NCard>
            </NGi>
          </NGrid>

          <!-- Quick Actions & Admin Features -->
          <NGrid :cols="2" :x-gap="16" class="content-grid">
            <NGi>
              <NCard title="Quick Actions" :segmented="{ content: true }">
                <NList>
                  <NListItem>
                    <NThing title="Start Patient Monitoring">
                      <template #description>Begin real-time monitoring session</template>
                      <template #action>
                        <NButton type="primary" size="small">Start</NButton>
                      </template>
                    </NThing>
                  </NListItem>

                  <NListItem>
                    <NThing title="View Medical Records">
                      <template #description>Access electronic medical records</template>
                      <template #action>
                        <NButton size="small">View EMR</NButton>
                      </template>
                    </NThing>
                  </NListItem>

                  <NListItem v-if="authStore.canAccessManagement">
                    <NThing title="Device Management">
                      <template #description>Manage connected medical devices</template>
                      <template #action>
                        <NButton size="small">Manage</NButton>
                      </template>
                    </NThing>
                  </NListItem>
                </NList>
              </NCard>
            </NGi>

            <NGi>
              <NCard title="System Status" :segmented="{ content: true }">
                <NSpace vertical>
                  <div class="status-item">
                    <div class="status-label">
                      <NIcon color="#18a058"><Wifi /></NIcon>
                      Network Connection
                    </div>
                    <NTag type="success" size="small">Stable</NTag>
                  </div>

                  <div class="status-item">
                    <div class="status-label">
                      <NIcon color="#2080f0"><Database /></NIcon>
                      Database Status
                    </div>
                    <NTag type="success" size="small">Online</NTag>
                  </div>

                  <div class="status-item">
                    <div class="status-label">
                      <NIcon color="#f0a020"><Server /></NIcon>
                      API Services
                    </div>
                    <NTag type="success" size="small">Running</NTag>
                  </div>

                  <div class="status-item" v-if="authStore.canManageWebhooks">
                    <div class="status-label">
                      <NIcon color="#722ed1"><Link /></NIcon>
                      Webhook Status
                    </div>
                    <NTag type="info" size="small">2 Active</NTag>
                  </div>
                </NSpace>
              </NCard>
            </NGi>
          </NGrid>
        </div>
        </NLayoutContent>
      </NLayout>
    </NLayout>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import {
  NLayout,
  NLayoutContent,
  NCard,
  NStatistic,
  NNumberAnimation,
  NGrid,
  NGi,
  NTag,
  NList,
  NListItem,
  NThing,
  NButton,
  NSpace,
  NIcon
} from 'naive-ui'
import {
  TrendingUp,
  Activity,
  DeviceDesktop,
  Wifi,
  Database,
  Server,
  Link
} from '@vicons/tabler'
import { useAuthStore } from '@/stores/auth'
import NavigationSidebar from '@/components/layout/NavigationSidebar.vue'
import AppHeader from '@/components/layout/AppHeader.vue'

const authStore = useAuthStore()
const navigationRef = ref()

// Breadcrumbs for the header
const breadcrumbs = ref([
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'overview', label: 'Overview' }
])

const handleClientChange = (clientId: string) => {
  // Handle client change logic here
  console.log('Client changed to:', clientId)
}
</script>

<style scoped>
/* Dashboard layout - fullscreen handled by global class */
.dashboard-container {
  /* Let NLayout handle its own layout */
}

/* Ensure the main dashboard layout takes full space */
.dashboard-layout {
  height: 100vh !important;
  width: 100vw !important;
}

/* Ensure all nested layouts take proper space */
.dashboard-container :deep(.n-layout) {
  height: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
}

.logo-container {
  padding: 16px;
  border-bottom: 1px solid #f0f0f0;
}

.logo {
  display: flex;
  /* align-items: center; */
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

.dashboard-content {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.welcome-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
}

.welcome-card :deep(.n-card-header) {
  color: white;
}

.welcome-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 24px;
}

.welcome-text h2 {
  margin: 0 0 8px 0;
  font-size: 24px;
  font-weight: 600;
}

.welcome-text p {
  margin: 0;
  opacity: 0.9;
}

.welcome-stats {
  display: flex;
  gap: 32px;
}

.welcome-stats :deep(.n-statistic .n-statistic-label) {
  color: rgba(255, 255, 255, 0.8);
}

.welcome-stats :deep(.n-statistic .n-statistic-value) {
  color: white;
}

.stats-grid {
  margin: 24px 0;
}

.content-grid {
  margin-top: 24px;
}

.status-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
}

.status-label {
  display: flex;
  align-items: center;
  gap: 8px;
}

@media (max-width: 768px) {
  .welcome-content {
    flex-direction: column;
    align-items: flex-start;
  }

  .welcome-stats {
    flex-wrap: wrap;
    gap: 16px;
  }

  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .content-grid {
    grid-template-columns: 1fr;
  }
}
</style>