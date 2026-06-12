<template>
  <el-container class="layout">
    <el-aside width="220px">
      <div class="logo">医疗管理平台</div>
      <el-menu :default-active="route.path" router>
        <!-- 首页：所有已登录用户均可见 -->
        <el-menu-item index="/dashboard">
          <el-icon><HomeFilled /></el-icon>首页
        </el-menu-item>

        <!-- 管理员功能（根据级别显示子项） -->
        <template v-if="userLevel >= 6">
          <el-sub-menu index="admin">
            <template #title>管理功能</template>
            <el-menu-item v-if="userLevel >= 6" index="/admin/users">用户审核</el-menu-item>
            <el-menu-item v-if="userLevel >= 7" index="/admin/blacklist">黑名单管理</el-menu-item>
            <el-menu-item v-if="userLevel >= 8" index="/admin/logs">操作日志</el-menu-item>
          </el-sub-menu>
        </template>

        <!-- 医生工作台（级别3及以上且角色为医生或护士长） -->
        <template v-if="userLevel >= 3 && (userRole === 'ROLE_DOCTOR' || userRole === 'ROLE_HEAD_NURSE' || userRole === 'ROLE_CHIEF')">
          <el-menu-item index="/doctor">
            <el-icon><List /></el-icon>工作台
          </el-menu-item>
        </template>

        <!-- 患者功能（级别1及以上，主要用于患者角色） -->
        <template v-if="userLevel >= 1 && userRole === 'ROLE_PATIENT'">
          <el-menu-item index="/patient/doctors">
            <el-icon><Avatar /></el-icon>医生列表
          </el-menu-item>
          <el-menu-item index="/patient/appointments">
            <el-icon><Calendar /></el-icon>我的预约
          </el-menu-item>
        </template>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="header-bar">
        <span class="welcome-text">欢迎，{{ userName }}</span>
        <el-button type="danger" @click="logout">退出</el-button>
      </el-header>
      <el-main>
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import request from '@/utils/request'
import { removeToken } from '@/utils/auth'
import { HomeFilled, List, Calendar, Avatar } from '@element-plus/icons-vue'

const router = useRouter()
const route = useRoute()
const userName = ref('')
const userRole = ref('')
const userLevel = ref(0)      // 权限级别

onMounted(async () => {
  try {
    const res = await request.get('/auth/me')
    // 假设接口返回的 data 中包含 level、role、realName（或 name）
    const userData = res.data
    userName.value = userData.realName || userData.name
    userRole.value = userData.role
    userLevel.value = userData.level || 0
  } catch (error) {
    console.error('获取用户信息失败', error)
  }
})

function logout() {
  removeToken()
  router.push('/login')
}
</script>

<style scoped>
.logo {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  font-weight: bold;
  color: #1677ff;
  border-bottom: 1px solid #e4e7ed;
}

.header-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  box-shadow: 0 1px 4px rgba(0,0,0,0.1);
  padding: 0 20px;
}

.welcome-text {
  font-size: 18px;
  font-weight: 500;
}

.layout {
  height: 100vh;
}
</style>