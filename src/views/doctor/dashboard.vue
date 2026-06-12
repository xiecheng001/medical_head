<template>
  <div class="doctor-dashboard">
    <!-- 统计卡片 -->
    <el-row :gutter="20">
      <el-col :xs="24" :sm="12" :lg="6">
        <el-card shadow="hover" class="stat-card">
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

    <!-- 今日预约列表 -->
    <el-card class="appointment-card">
      <template #header>
        <div class="card-header">
          <span class="title">今日预约列表</span>
          <el-button type="primary" @click="fetchAppointments">
            <el-icon><Refresh /></el-icon>刷新
          </el-button>
        </div>
      </template>

      <el-table :data="appointments" v-loading="loading" stripe>
        <el-table-column prop="patientName" label="患者姓名" min-width="100" />
        <el-table-column prop="patientPhone" label="手机号" min-width="120" />
        <el-table-column prop="appointmentTime" label="预约时间" min-width="160">
          <template #default="{ row }">
            {{ formatTime(row.appointmentTime) }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" min-width="100">
          <template #default="{ row }">
            <el-tag :type="statusTag(row.status)">
              {{ statusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" min-width="160" fixed="right">
          <template #default="{ row }">
            <el-button
                v-if="row.status === 'BOOKED'"
                type="success"
                size="small"
                @click="handleComplete(row.id)"
            >
              完成
            </el-button>
            <el-button
                v-if="row.status === 'BOOKED'"
                type="warning"
                size="small"
                @click="handleMiss(row.id)"
            >
              标记爽约
            </el-button>
            <span v-else style="color: #999;">--</span>
          </template>
        </el-table-column>
      </el-table>
      <div v-if="appointments.length === 0" class="empty-tip">
        暂无预约记录
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import request from '@/utils/request'
import dayjs from 'dayjs'   // 建议安装 dayjs 格式化时间，也可用原生 Date

const appointments = ref([])
const loading = ref(false)

const stats = reactive({
  todayAppointments: 0,
  pendingAppointments: 0,
  completedAppointments: 0,
  missedAppointments: 0
})

// 获取今日预约列表和统计数据
async function fetchAppointments() {
  loading.value = true
  try {
    const res = await request.get('/doctor/appointments/today')
    const data = res.data
    appointments.value = data.appointments || []
    if (data.stats) {
      stats.todayAppointments = data.stats.today || 0
      stats.pendingAppointments = data.stats.pending || 0
      stats.completedAppointments = data.stats.completed || 0
      stats.missedAppointments = data.stats.missed || 0
    }
  } catch (e) {
    ElMessage.error('加载预约列表失败')
  } finally {
    loading.value = false
  }
}

// 完成预约
async function handleComplete(id) {
  try {
    await ElMessageBox.confirm('确认标记为已完成？', '提示', { type: 'info' })
    await request.put(`/doctor/appointments/${id}/complete`)
    ElMessage.success('已标记完成')
    fetchAppointments()
  } catch (e) {
    // 取消操作或请求错误
  }
}

// 标记爽约
async function handleMiss(id) {
  try {
    await ElMessageBox.confirm('确认标记为爽约？该患者爽约次数会被记录。', '警告', {
      type: 'warning',
      confirmButtonClass: 'el-button--danger'
    })
    await request.put(`/doctor/appointments/${id}/miss`)
    ElMessage.success('已标记爽约')
    fetchAppointments()
  } catch (e) {
    // 取消操作或请求错误
  }
}

// 状态标签颜色
function statusTag(status) {
  switch (status) {
    case 'BOOKED': return 'warning'
    case 'COMPLETED': return 'success'
    case 'CANCELLED': return 'info'
    case 'MISSED': return 'danger'
    default: return ''
  }
}

// 状态中文显示
function statusText(status) {
  switch (status) {
    case 'BOOKED': return '已预约'
    case 'COMPLETED': return '已完成'
    case 'CANCELLED': return '已取消'
    case 'MISSED': return '爽约'
    default: return status
  }
}

// 格式化时间（推荐 dayjs，亦可用原生）
function formatTime(time) {
  if (!time) return ''
  return dayjs(time).format('YYYY-MM-DD HH:mm')
}

onMounted(() => {
  fetchAppointments()
})
</script>

<style scoped>
.doctor-dashboard {
  padding: 20px;
  background: var(--dash-bg, #f5f7fa);
  min-height: 100%;
}

.stat-card {
  text-align: center;
  margin-bottom: 20px;
}

.appointment-card {
  margin-top: 10px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.title {
  font-size: 16px;
  font-weight: 600;
}

.empty-tip {
  text-align: center;
  color: #999;
  padding: 40px 0;
}
</style>