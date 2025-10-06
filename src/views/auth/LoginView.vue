<template>
  <div class="fullscreen-view login-container">
    <!-- Left Column - Company Branding -->
    <div class="brand-section">
      <div class="brand-content">
        <div class="brand-logo">
          <div class="logo-icon">
            <NIcon size="80" color="white">
              <Heart />
            </NIcon>
          </div>
          <h1 class="brand-title">TeleMed Platform</h1>
          <p class="brand-subtitle">Healthcare Management System</p>
        </div>

        <div class="brand-features">
          <div class="feature-item">
            <NIcon size="24" color="rgba(255,255,255,0.8)">
              <Heart />
            </NIcon>
            <span>Real-time Patient Monitoring</span>
          </div>
          <div class="feature-item">
            <NIcon size="24" color="rgba(255,255,255,0.8)">
              <Users />
            </NIcon>
            <span>Healthcare Facility Management</span>
          </div>
          <div class="feature-item">
            <NIcon size="24" color="rgba(255,255,255,0.8)">
              <FileText />
            </NIcon>
            <span>Electronic Medical Records</span>
          </div>
          <div class="feature-item">
            <NIcon size="24" color="rgba(255,255,255,0.8)">
              <Settings />
            </NIcon>
            <span>Device Management</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Right Column - Login Form -->
    <div class="form-section">
      <div class="form-content">
        <div class="form-header">
          <h2>Welcome Back</h2>
          <p>Sign in to access your dashboard</p>
        </div>

        <NForm
          :model="formData"
          :rules="rules"
          ref="formRef"
          size="large"
          class="login-form"
        >
          <NFormItem path="email" class="form-item">
            <NInput
              v-model:value="formData.email"
              placeholder="Email Address"
              :input-props="{ autocomplete: 'username' }"
            >
              <template #prefix>
                <NIcon>
                  <Mail />
                </NIcon>
              </template>
            </NInput>
          </NFormItem>

          <NFormItem path="password" class="form-item">
            <NInput
              v-model:value="formData.password"
              type="password"
              placeholder="Password"
              :input-props="{ autocomplete: 'current-password' }"
              @keyup.enter="handleLogin"
            >
              <template #prefix>
                <NIcon>
                  <Lock />
                </NIcon>
              </template>
            </NInput>
          </NFormItem>

          <NFormItem>
            <NButton
              type="primary"
              size="large"
              :loading="loading"
              :block="true"
              @click="handleLogin"
              class="login-button"
            >
              Sign In
            </NButton>
          </NFormItem>
        </NForm>

        <div class="demo-credentials">
          <NDivider style="margin: 32px 0;">Demo Credentials</NDivider>
          <div class="credentials-grid">
            <NCard size="small" class="credential-card" @click="fillCredentials('admin')">
              <div class="credential-content">
                <NText strong>Administrator</NText>
                <NText depth="3" style="font-size: 12px;">admin@telemedicine.com</NText>
              </div>
            </NCard>
            <NCard size="small" class="credential-card" @click="fillCredentials('doctor')">
              <div class="credential-content">
                <NText strong>Doctor</NText>
                <NText depth="3" style="font-size: 12px;">doctor@telemedicine.com</NText>
              </div>
            </NCard>
          </div>
        </div>

        <div class="form-footer">
          <NText depth="3" style="font-size: 12px;">
            © 2024 TeleMed Platform. All rights reserved.
          </NText>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  useMessage,
  type FormInst,
  NForm,
  NFormItem,
  NInput,
  NButton,
  NIcon,
  NCard,
  NText,
  NDivider,
  NSpin
} from 'naive-ui'
import { Mail, Lock, Heart, Users, FileText, Settings } from '@vicons/tabler'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const message = useMessage()
const authStore = useAuthStore()

const formRef = ref<FormInst | null>(null)
const loading = ref(false)
const isLoadingConfig = ref(true)

const formData = reactive({
  email: '',
  password: ''
})

const rules = {
  email: {
    required: true,
    message: 'Email is required',
    trigger: 'blur'
  },
  password: {
    required: true,
    message: 'Password is required',
    trigger: 'blur'
  }
}

const fillCredentials = (type: 'admin' | 'doctor') => {
  if (type === 'admin') {
    formData.email = 'admin@telemedicine.com'
    formData.password = 'admin123'
  } else {
    formData.email = 'doctor@telemedicine.com'
    formData.password = 'doctor123'
  }
}

const handleLogin = async () => {
  if (!formRef.value) return

  try {
    await formRef.value.validate()
    loading.value = true

    const result = await authStore.login({
      email: formData.email,
      password: formData.password
    })

    if (result.success && result.userData) {
      message.success(`Welcome ${result.userData.fullName || result.userData.username}`, {
        duration: 3000
      })
      router.push('/dashboard')
    } else {
      message.error(result.error || 'Login failed. Please check your credentials.')
    }
  } catch (error) {
    message.error('Please fill in all required fields.')
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  // Check for session notification
  if (localStorage.getItem('sesnotify') === 'on') {
    message.warning('Session expired. Please login again.', {
      duration: 4000
    })
    localStorage.removeItem('sesnotify')
  }

  // Fetch distributor configuration
  isLoadingConfig.value = true
  await authStore.fetchDistributorConfig()
  isLoadingConfig.value = false
})
</script>

<style scoped>
/* Additional styling for login layout - fullscreen handled by global class */
.login-container {
  flex-direction: row; /* 2-column layout */
}

/* Left Column - Brand Section */
.brand-section {
  flex: 1;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
  color: white;
}

.brand-content {
  max-width: 500px;
  text-align: center;
}

.brand-logo {
  margin-bottom: 60px;
}

.logo-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 120px;
  height: 120px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  margin: 0 auto 24px;
  backdrop-filter: blur(10px);
}

.brand-title {
  font-size: 42px;
  font-weight: 700;
  margin: 0 0 12px 0;
  color: white;
}

.brand-subtitle {
  font-size: 20px;
  color: rgba(255, 255, 255, 0.9);
  margin: 0;
  font-weight: 300;
}

.brand-features {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 16px;
  color: rgba(255, 255, 255, 0.9);
}

/* Right Column - Form Section */
.form-section {
  flex: 1;
  background: white !important;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px;
  min-width: 480px;
  color: #1a1a1a !important;
}

.form-content {
  width: 100%;
  max-width: 400px;
  color: #1a1a1a !important;
}

.form-section :deep(.n-form) {
  display: block !important;
  opacity: 1 !important;
  visibility: visible !important;
}

.form-section :deep(.n-form-item) {
  display: block !important;
  margin-bottom: 24px !important;
}

.form-section :deep(.n-input) {
  background: white !important;
  color: #1a1a1a !important;
}

.form-section :deep(.n-input__input) {
  color: #1a1a1a !important;
}

.form-section :deep(.n-input__placeholder) {
  color: #999 !important;
}

.form-header {
  text-align: center;
  margin-bottom: 40px;
}

.form-header h2 {
  font-size: 32px;
  font-weight: 700;
  color: #1a1a1a !important;
  margin: 0 0 8px 0;
}

.form-header p {
  font-size: 16px;
  color: #666 !important;
  margin: 0;
}

.login-form {
  margin-bottom: 32px;
  display: block !important;
  width: 100%;
}

.form-item {
  margin-bottom: 24px;
  display: block !important;
}

.form-item :deep(.n-form-item-blank) {
  margin-bottom: 24px;
}

.login-button {
  height: 48px;
  font-size: 16px;
  font-weight: 600;
  border-radius: 8px;
}

.demo-credentials {
  margin: 32px 0;
}

.credentials-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.credential-card {
  cursor: pointer;
  transition: all 0.2s ease;
  border: 2px solid #e0e0e0 !important;
  border-radius: 8px;
}

.credential-card:hover {
  border-color: #1890ff !important;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(24, 144, 255, 0.15);
}

.credential-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.form-footer {
  text-align: center;
  margin-top: 40px;
  padding-top: 24px;
  border-top: 1px solid #f0f0f0;
}

/* Responsive Design */
@media (max-width: 768px) {
  .login-container {
    flex-direction: column;
  }

  .brand-section {
    flex: none;
    min-height: 40vh;
    padding: 32px 20px;
  }

  .brand-title {
    font-size: 32px;
  }

  .brand-subtitle {
    font-size: 16px;
  }

  .feature-item {
    font-size: 14px;
  }

  .form-section {
    flex: none;
    min-width: auto;
    padding: 32px 20px;
  }

  .form-header h2 {
    font-size: 28px;
  }

  .credentials-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 480px) {
  .brand-features {
    display: none;
  }

  .brand-logo {
    margin-bottom: 20px;
  }

  .logo-icon {
    width: 80px;
    height: 80px;
  }

  .brand-title {
    font-size: 28px;
  }

  .form-header h2 {
    font-size: 24px;
  }
}
</style>