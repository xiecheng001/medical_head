<template>
  <div class="doctors-page">
    <!-- 科室列表视图 -->
    <template v-if="!selectedDepartment">
      <el-card>
        <template #header>
          <span class="title">选择科室</span>
          <el-input
              v-model="searchDept"
              placeholder="搜索科室"
              style="width:200px; margin-left:10px"
              clearable
          />
        </template>
        <el-row :gutter="20">
          <el-col
              v-for="dept in filteredDepartments"
              :key="dept"
              :xs="12" :sm="8" :lg="6"
          >
            <el-card shadow="hover" class="dept-card" @click="selectDepartment(dept)">
              <div class="dept-name">{{ dept }}</div>
            </el-card>
          </el-col>
        </el-row>
        <el-empty v-if="filteredDepartments.length === 0" description="暂无科室" />
      </el-card>
    </template>

    <!-- 医生列表视图（选中科室后） -->
    <template v-else>
      <el-card>
        <template #header>
          <div class="header-with-back">
            <el-button text @click="selectedDepartment = ''">
              <el-icon><ArrowLeft /></el-icon> 返回科室列表
            </el-button>
            <span class="title">{{ selectedDepartment }} - 医生列表</span>
            <el-input
                v-model="searchDoctor"
                placeholder="搜索医生姓名"
                style="width:200px; margin-left:10px"
                clearable
            />
          </div>
        </template>
        <el-row :gutter="20">
          <el-col
              v-for="doc in filteredDoctors"
              :key="doc.id"
              :xs="24" :sm="12" :lg="8"
          >
            <el-card shadow="hover" class="doctor-card">
              <p><strong>{{ doc.realName }}</strong></p>
              <p>科室：{{ doc.department }} - {{ doc.subDepartment }}</p>
              <el-button type="primary" @click="$router.push(`/patient/book/${doc.id}`)">预约挂号</el-button>
            </el-card>
          </el-col>
        </el-row>
        <el-empty v-if="filteredDoctors.length === 0" description="该科室暂无医生" />
      </el-card>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ArrowLeft } from '@element-plus/icons-vue'
import request from '@/utils/request'

// 科室相关
const departments = ref([])
const selectedDepartment = ref('')
const searchDept = ref('')

// 医生相关
const allDoctors = ref([])
const searchDoctor = ref('')

// 过滤科室（根据搜索）
const filteredDepartments = computed(() => {
  if (!searchDept.value) return departments.value
  return departments.value.filter(d => d.includes(searchDept.value))
})

// 加载所有科室（从后端或本地缓存）
async function loadDepartments() {
  // 如果后端有科室列表接口，调用之；否则从医生列表中提取
  const res = await request.get('/patient/doctors') // 可能需要无参获取所有医生，再提取科室
  // 假设返回的医生数据中包含 department 字段
  const doctors = res.data || []
  // 提取去重科室
  const deptSet = new Set(doctors.map(d => d.department).filter(Boolean))
  departments.value = Array.from(deptSet).sort()
  // 缓存所有医生（用于后续搜索）
  allDoctors.value = doctors
}

// 选中科室后，过滤该科室的医生
const filteredDoctors = computed(() => {
  if (!selectedDepartment.value) return []
  let list = allDoctors.value.filter(d => d.department === selectedDepartment.value)
  if (searchDoctor.value) {
    list = list.filter(d => d.realName.includes(searchDoctor.value))
  }
  return list
})

// 点击科室
function selectDepartment(dept) {
  selectedDepartment.value = dept
  searchDoctor.value = ''
  // 重新请求该科室的医生（如果后端有按科室筛选的接口，更精确）
  fetchDoctorsByDepartment(dept)
}

// 获取指定科室的医生（调用后端接口）
async function fetchDoctorsByDepartment(department) {
  const res = await request.get('/patient/doctors', { params: { department } })
  allDoctors.value = res.data || []
}

onMounted(() => {
  loadDepartments()
})
</script>

<style scoped>
.doctors-page { padding: 20px; }
.title { font-size: 16px; font-weight: 600; }
.dept-card {
  text-align: center;
  cursor: pointer;
  transition: transform 0.2s;
  margin-bottom: 15px;
}
.dept-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 25px rgba(0,0,0,0.1);
}
.dept-name {
  font-size: 16px;
  font-weight: 500;
  padding: 10px;
}
.header-with-back {
  display: flex;
  align-items: center;
  gap: 10px;
}
.doctor-card {
  margin-bottom: 15px;
}
</style>