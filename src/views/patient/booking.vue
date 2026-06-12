<template>
  <div class="booking-page">
    <el-card>
      <template #header><h3>预约 - {{ doctor.realName }}</h3></template>
      <el-form label-width="100px">
        <el-form-item label="可用时段">
          <el-radio-group v-model="selectedSlot" class="slot-group">
            <el-radio-button v-for="slot in availableSlots" :key="slot.startTime"
                             :label="slot.startTime" :disabled="!slot.available">
              {{ formatSlot(slot.startTime) }}
            </el-radio-button>
          </el-radio-group>
          <div v-if="!availableSlots.length" style="color:#999;margin-top:10px">暂无可用时段</div>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="submitBooking" :disabled="!selectedSlot">确认预约</el-button>
          <el-button @click="$router.back()">返回</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import request from '@/utils/request'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'

const route = useRoute()
const router = useRouter()
const doctorId = route.params.doctorId
const doctor = ref({})
const availableSlots = ref([])
const selectedSlot = ref('')

onMounted(async () => {
  const res = await request.get(`/patient/doctors/${doctorId}`)
  doctor.value = res.data
  availableSlots.value = res.data.schedule || []
})

function formatSlot(startTime) {
  return dayjs(startTime).format('MM-DD HH:mm')
}

async function submitBooking() {
  if (!selectedSlot.value) return
  await request.post('/patient/appointments', {
    doctorId: doctorId,
    appointmentTime: selectedSlot.value
  })
  ElMessage.success('预约成功')
  router.push('/patient/appointments')
}
</script>