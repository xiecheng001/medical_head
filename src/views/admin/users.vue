<template>
  <div>
    <el-tabs v-model="activeTab" @tab-change="fetchUsers">
      <el-tab-pane label="待审核" name="pending">
        <el-table :data="pendingUsers" v-loading="loading">
          <el-table-column prop="name" label="用户名" />
          <el-table-column prop="realName" label="真实姓名" />
          <el-table-column prop="role" label="角色">
            <template #default="{ row }">
              {{ row.role === 'ROLE_DOCTOR' ? '医生' : '患者' }}
            </template>
          </el-table-column>
          <el-table-column label="操作">
            <template #default="{ row }">
              <el-button type="success" size="small" @click="approve(row.id)">通过</el-button>
              <el-button type="warning" size="small" @click="showDetail(row)">详情</el-button>
              <el-button type="danger" size="small" @click="openReject(row)">拒绝</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <el-tab-pane label="已审核" name="approved">
        <el-table :data="approvedUsers" v-loading="loading">
          <el-table-column prop="name" label="用户名" />
          <el-table-column prop="realName" label="真实姓名" />
          <el-table-column prop="role" label="角色">
            <template #default="{ row }">
              {{ row.role === 'ROLE_DOCTOR' ? '医生' : '患者' }}
            </template>
          </el-table-column>
          <el-table-column prop="enabled" label="状态">
            <template #default="{ row }">
              <el-tag :type="row.enabled === '1' ? 'success' : 'danger'">
                {{ row.enabled === '1' ? '已通过' : '已拒绝' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作">
            <template #default="{ row }">
              <el-button size="small" @click="showDetail(row)">详情</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>
    </el-tabs>

    <!-- 用户详情对话框 -->
    <el-dialog v-model="detailVisible" title="用户详情" width="550px">
      <el-descriptions :column="1" border v-if="currentUser">
        <el-descriptions-item label="用户名">{{ currentUser.name }}</el-descriptions-item>
        <el-descriptions-item label="真实姓名">{{ currentUser.realName }}</el-descriptions-item>
        <el-descriptions-item label="身份证号">{{ currentUser.idCard }}</el-descriptions-item>
        <el-descriptions-item label="角色">
          <el-tag>{{ currentUser.role === 'ROLE_DOCTOR' ? '医生' : '患者' }}</el-tag>
        </el-descriptions-item>
        <template v-if="currentUser.role === 'ROLE_DOCTOR'">
          <el-descriptions-item label="执业证书编号">{{ currentUser.certificateNo }}</el-descriptions-item>
          <el-descriptions-item label="证书照片">
            <img
                v-for="(img, idx) in certificateImages"
                :key="idx"
                :src="img"
                style="width:100px;margin:5px;border-radius:4px;"
            />
            <span v-if="!certificateImages.length">未上传</span>
          </el-descriptions-item>
        </template>
      </el-descriptions>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 拒绝对话框 -->
    <el-dialog v-model="rejectVisible" title="拒绝原因" width="450px">
      <el-form label-position="top">
        <el-form-item label="拒绝原因">
          <el-input v-model="rejectReason" type="textarea" placeholder="请输入拒绝原因" />
        </el-form-item>
        <el-form-item>
          <el-checkbox v-model="addToBlacklist">同时加入黑名单</el-checkbox>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="rejectVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmReject">确认拒绝</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import request from '@/utils/request'

const route = useRoute()
const activeTab = ref('pending')        // 当前激活的标签页
const filterRole = ref('')              // 角色筛选（用于仪表盘跳转）
const loading = ref(false)

// 用户列表
const pendingUsers = ref([])
const approvedUsers = ref([])

// 拒绝相关
const rejectVisible = ref(false)
const rejectReason = ref('')
const addToBlacklist = ref(true)
const currentRejectUser = ref(null)     // 当前正在拒绝的用户对象

// 详情相关
const detailVisible = ref(false)
const currentUser = ref(null)

// 证书图片解析
const certificateImages = computed(() => {
  if (currentUser.value?.certificateImages) {
    return currentUser.value.certificateImages.split(',').filter(Boolean)
  }
  return []
})

// 初始化：读取路由参数并加载数据
onMounted(() => {
  // 来自仪表盘的筛选参数
  if (route.query.status) {
    activeTab.value = route.query.status // 'pending' 或 'approved'
  }
  if (route.query.role) {
    filterRole.value = route.query.role // 'doctor' 或 'patient'
  }
  fetchUsers()
})

// 获取用户列表
async function fetchUsers() {
  loading.value = true
  try {
    // 根据当前标签页获取对应状态的用户
    const enabled = activeTab.value === 'pending' ? '0' : ''  // 已审核包含 "1" 和 "2"
    const params = {}
    if (enabled) params.enabled = enabled
    if (filterRole.value) params.role = filterRole.value

    const res = await request.get('/admin/users', { params })
    const users = res.data || []

    if (activeTab.value === 'pending') {
      pendingUsers.value = users
    } else {
      approvedUsers.value = users.filter(u => u.enabled !== '0')
    }
  } catch (e) {
    ElMessage.error('加载用户列表失败')
  } finally {
    loading.value = false
  }
}

// 审核通过
async function approve(id) {
  try {
    await request.put(`/admin/users/${id}/approve`)
    ElMessage.success('审核通过')
    fetchUsers() // 刷新列表
  } catch (e) {
    // 错误已在拦截器处理
  }
}

// 打开拒绝对话框
function openReject(user) {
  currentRejectUser.value = user
  rejectReason.value = '资质不符合要求'
  addToBlacklist.value = true
  rejectVisible.value = true
}

// 确认拒绝
async function confirmReject() {
  if (!currentRejectUser.value) return
  const role = currentRejectUser.value.role === 'ROLE_DOCTOR' ? 'DOCTOR' : 'PATIENT'
  try {
    await request.put(`/admin/users/${currentRejectUser.value.id}/reject`, null, {
      params: {
        reason: rejectReason.value,
        addToBlacklist: addToBlacklist.value,
        type: role
      }
    })
    ElMessage.success('已拒绝')
    rejectVisible.value = false
    fetchUsers()
  } catch (e) {
    // 错误已在拦截器处理
  }
}

// 查看用户详情
async function showDetail(user) {
  try {
    const res = await request.get(`/admin/users/${user.id}`)
    currentUser.value = res.data
    detailVisible.value = true
  } catch (e) {
    ElMessage.error('获取用户详情失败')
  }
}
</script>

<style scoped>
/* 可根据需要添加样式 */
</style>