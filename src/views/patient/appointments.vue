<template>
  <div class="appointments-page">
    <el-card>
      <template #header>
        <span class="title">我的预约</span>
      </template>
      <el-table :data="appointments" v-loading="loading">
        <el-table-column prop="doctorName" label="医生" />
        <el-table-column prop="appointmentTime" label="预约时间">
          <template #default="{row}">{{ formatTime(row.appointmentTime) }}</template>
        </el-table-column>
        <el-table-column prop="status" label="状态">
          <template #default="{row}">
            <el-tag :type="statusTag(row.status)">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作">
          <template #default="{row}">
            <el-button
                v-if="row.status === 'BOOKED'"
                type="danger" size="small"
                @click="cancelAppointment(row.id)"
            >取消预约</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '@/utils/request'
import dayjs from 'dayjs'

const appointments = ref([])
const loading = ref(false)

onMounted(() => {
  fetchAppointments()
})

async function fetchAppointments() {
  loading.value = true
  const res = await request.get('/patient/appointments')
  appointments.value = res.data || []
  loading.value = false
}

async function cancelAppointment(id) {
  try {
    await ElMessageBox.confirm('确定取消此预约？', '提示', { type: 'warning' })
    await request.put(`/patient/appointments/${id}/cancel`)
    ElMessage.success('已取消')
    fetchAppointments()
  } catch { /* 用户取消操作 */ }
}

function formatTime(time) {
  return dayjs(time).format('YYYY-MM-DD HH:mm')
}

function statusTag(status) {
  return status === 'BOOKED' ? 'warning' : status === 'COMPLETED' ? 'success' : status === 'CANCELLED' ? 'info' : 'danger'
}

function statusText(status) {
  const map = { BOOKED: '已预约', COMPLETED: '已完成', CANCELLED: '已取消', MISSED: '爽约' }
  return map[status] || status
}
</script>

<style scoped>
.appointments-page { padding: 20px; }
.title { font-size: 16px; font-weight: 600; }
</style>