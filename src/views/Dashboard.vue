<template>
  <div class="dashboard">
    <!-- 管理员/管理角色仪表盘（级别6及以上） -->
    <template v-if="userLevel >= 6">
      <el-row :gutter="20">
        <el-col :xs="24" :sm="12" :lg="6">
          <el-card shadow="hover" class="stat-card clickable" @click="goTo('/admin/users', { status: 'pending', role: 'doctor' })">
            <el-statistic title="待审核医生" :value="stats.pendingDoctors" />
          </el-card>
        </el-col>
        <el-col :xs="24" :sm="12" :lg="6">
          <el-card shadow="hover" class="stat-card clickable" @click="goTo('/admin/users', { status: 'pending', role: 'patient' })">
            <el-statistic title="待审核患者" :value="stats.pendingPatients" />
          </el-card>
        </el-col>
        <el-col :xs="24" :sm="12" :lg="6">
          <el-card shadow="hover" class="stat-card clickable" @click="goTo('/admin/blacklist')">
            <el-statistic title="黑名单总数" :value="stats.totalBlacklist" />
          </el-card>
        </el-col>
        <el-col :xs="24" :sm="12" :lg="6">
          <el-card shadow="hover" class="stat-card">
            <el-statistic title="今日预约" :value="stats.todayAppointments" />
          </el-card>
        </el-col>
        <el-col :xs="24" :sm="12" :lg="6">
          <el-card shadow="hover" class="stat-card clickable" @click="goTo('/admin/logs', { status: 'pending' })">
            <el-statistic title="操作日志" :value="stats.pendingPatients" />
          </el-card>
          </el-col>
      </el-row>
    </template>

    <!-- 医生仪表盘（级别3及以上，但不是管理角色） -->
    <template v-else-if="userLevel >= 3 && userLevel < 6">
      <el-row :gutter="20">
        <el-col :xs="24" :sm="12" :lg="6">
          <el-card shadow="hover" class="stat-card clickable" @click="$router.push('/doctor')">
            <el-statistic title="今日预约" :value="stats.todayAppointments" />
          </el-card>
        </el-col>
        <el-col :xs="24" :sm="12" :lg="6">
          <el-card shadow="hover" class="stat-card">
            <el-statistic title="待就诊" :value="stats.pendingAppointments" />
          </el-card>
        </el-col>
        <el-col :xs="24" :sm="12" :lg="6">
          <el-card shadow="hover" class="stat-card">
            <el-statistic title="已完成" :value="stats.completedAppointments" />
          </el-card>
        </el-col>
        <el-col :xs="24" :sm="12" :lg="6">
          <el-card shadow="hover" class="stat-card">
            <el-statistic title="爽约数" :value="stats.missedAppointments" />
          </el-card>
        </el-col>
      </el-row>
    </template>

    <!-- 患者仪表盘（级别1-2） -->
    <template v-else-if="userLevel >= 1 && userLevel < 3">
      <el-row :gutter="20">
        <el-col :span="16">
          <el-card>
            <template #header><h3>挂号流程</h3></template>
            <el-steps :active="currentStep" finish-status="success" simple>
              <el-step title="选择医生" />
              <el-step title="选择时间" />
              <el-step title="确认预约" />
            </el-steps>
          </el-card>
          <el-card style="margin-top:20px">
            <template #header><h3>即将到来的预约</h3></template>
            <div v-if="upcoming.length">
              <div v-for="app in upcoming" :key="app.id" class="appointment-item">
                <div class="app-info">
                  <span class="doctor-name">医生：{{ app.doctorName }}</span>
                  <span class="app-time">时间：{{ formatTime(app.appointmentTime) }}</span>
                </div>
                <div class="countdown" :class="{ urgent: app.distanceMinutes < 60 }">
                  距离预约还有 {{ distanceText(app.distanceMinutes) }}
                </div>
              </div>
            </div>
            <el-empty v-else description="暂无预约" />
          </el-card>
        </el-col>
        <el-col :span="8">
          <el-card>
            <template #header><h3>快捷入口</h3></template>
            <div class="quick-actions">
              <el-button type="primary" @click="$router.push('/patient/doctors')" style="width:100%;margin-bottom:10px">
                我要挂号
              </el-button>
              <el-button @click="$router.push('/patient/appointments')" style="width:100%">
                我的预约
              </el-button>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </template>

    <!-- 待审核或未知角色 -->
    <template v-else>
      <el-card class="welcome-card">
        <h3>欢迎您，{{ userName }}</h3>
        <p v-if="userLevel === 0">您的账号正在审核中，请耐心等待管理员审核。</p>
        <p v-else>欢迎使用慧医管理平台</p>
      </el-card>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import request from '@/utils/request'
import { getUserLevel, getUserRole } from '@/utils/auth'
import dayjs from 'dayjs'

const router = useRouter()
const userLevel = ref(getUserLevel())
const userRole = ref(getUserRole())
const userName = ref('')
const currentStep = ref(0)
const upcoming = ref([])

const stats = ref({
  // 管理员字段
  pendingDoctors: 0,
  pendingPatients: 0,
  totalBlacklist: 0,
  todayAppointments: 0,
  // 医生字段
  pendingAppointments: 0,
  completedAppointments: 0,
  missedAppointments: 0
})

// 获取管理员统计数据（级别≥6）
async function fetchAdminDashboard() {
  try {
    const res = await request.get('/admin/dashboard')
    if (res.data) {
      stats.value.pendingDoctors = res.data.pendingDoctors || 0
      stats.value.pendingPatients = res.data.pendingPatients || 0
      stats.value.totalBlacklist = res.data.totalBlacklist || 0
      stats.value.todayAppointments = res.data.todayAppointments || 0
    }
  } catch (e) {
    console.error('获取管理员仪表盘失败', e)
  }
}

// 获取医生统计数据（级别≥3）
async function fetchDoctorDashboard() {
  try {
    const res = await request.get('/doctor/appointments/today')
    if (res.data && res.data.stats) {
      stats.value.todayAppointments = res.data.stats.today || 0
      stats.value.pendingAppointments = res.data.stats.pending || 0
      stats.value.completedAppointments = res.data.stats.completed || 0
      stats.value.missedAppointments = res.data.stats.missed || 0
    }
  } catch (e) {
    console.error('获取医生仪表盘失败', e)
  }
}

// 获取患者仪表盘数据（级别≥1）
async function fetchPatientDashboard() {
  try {
    const res = await request.get('/patient/dashboard')
    if (res.data) {
      upcoming.value = res.data.upcoming || []
      currentStep.value = upcoming.value.length > 0 ? 2 : 0
    }
  } catch (e) {
    console.error('获取患者仪表盘失败', e)
  }
}

// 获取用户信息
async function fetchUserInfo() {
  try {
    const res = await request.get('/auth/me')
    userName.value = res.data.realName || res.data.name
    // 更新缓存的角色和级别（以防发生变化）
    if (res.data.role !== userRole.value) {
      localStorage.setItem('userRole', res.data.role)
      userRole.value = res.data.role
    }
    if (res.data.level !== userLevel.value) {
      localStorage.setItem('userLevel', res.data.level)
      userLevel.value = res.data.level
    }
  } catch (e) {
    console.error('获取用户信息失败', e)
  }
}

function goTo(path, query) {
  router.push({ path, query })
}

function formatTime(time) {
  return dayjs(time).format('YYYY-MM-DD HH:mm')
}

function distanceText(minutes) {
  if (minutes < 0) return '已过期'
  if (minutes < 60) return minutes + '分钟'
  const hours = Math.floor(minutes / 60)
  return hours + '小时' + (minutes % 60 > 0 ? minutes % 60 + '分钟' : '')
}

onMounted(async () => {
  await fetchUserInfo()
  // 根据级别加载对应仪表盘数据
  if (userLevel.value >= 6) {
    await fetchAdminDashboard()
  } else if (userLevel.value >= 3) {
    await fetchDoctorDashboard()
  } else if (userLevel.value >= 1) {
    await fetchPatientDashboard()
  }
})
</script>

<style scoped>
.dashboard {
  background: var(--dash-bg, #f5f7fa);
  min-height: 100%;
  padding: 20px;
  border-radius: 8px;
}
.stat-card {
  text-align: center;
  margin-bottom: 20px;
  transition: transform 0.2s, box-shadow 0.2s;
}
.clickable {
  cursor: pointer;
}
.clickable:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 25px rgba(0,0,0,0.1);
}
.welcome-card {
  text-align: center;
  padding: 40px;
}
.welcome-card h3 {
  font-size: 24px;
  color: #303133;
  margin-bottom: 16px;
}
.welcome-card p {
  color: #909399;
  font-size: 14px;
}
.appointment-item {
  padding: 12px 0;
  border-bottom: 1px solid #f0f0f0;
}
.appointment-item:last-child {
  border-bottom: none;
}
.app-info {
  display: flex;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 14px;
}
.doctor-name {
  color: #303133;
  font-weight: 500;
}
.app-time {
  color: #606266;
}
.countdown {
  color: #1677ff;
  font-size: 13px;
}
.countdown.urgent {
  color: #e6a23c;
  font-weight: 500;
}
.quick-actions {
  padding: 10px 0;
}
:deep(.el-statistic__head) {
  font-size: 14px;
  color: #606266;
  margin-bottom: 8px;
}
:deep(.el-statistic__number) {
  font-size: 28px;
  font-weight: 600;
  color: #1677ff;
}
</style>