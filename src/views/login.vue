<template>
  <div class="login-wrapper">
    <!-- 背景装饰 -->
    <div class="bg-decoration">
      <div class="circle circle-1"></div>
      <div class="circle circle-2"></div>
      <div class="circle circle-3"></div>
    </div>

    <!-- 登录卡片 -->
    <div class="login-card">
      <!-- 品牌头部 -->
      <div class="card-header">
        <div class="brand-icon">
          <el-icon :size="42"><Plus /></el-icon>
        </div>
        <h1 class="brand-name">慧医管理平台</h1>
        <p class="brand-desc">专业医疗后台管理系统</p>
      </div>

      <!-- 登录方式切换：密码 / 验证码 -->
      <div class="login-mode-tabs">
        <el-radio-group v-model="loginMode" size="default">
          <el-radio-button value="password">密码登录</el-radio-button>
          <el-radio-button value="code">验证码登录</el-radio-button>
        </el-radio-group>
      </div>

      <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          class="login-form"
          size="large"
          @submit.prevent="login"
      >
        <!-- 统一输入框：用户名或手机号 -->
        <el-form-item prop="account">
          <el-input
              v-model="form.account"
              placeholder="请输入用户名或手机号"
              :prefix-icon="User"
              clearable
          />
        </el-form-item>

        <!-- 密码输入框（密码模式） -->
        <el-form-item v-if="loginMode === 'password'" prop="password">
          <el-input
              v-model="form.password"
              type="password"
              placeholder="请输入密码"
              :prefix-icon="Lock"
              show-password
              @keyup.enter="login"
          />
        </el-form-item>

        <!-- 验证码输入框（验证码模式） -->
        <el-form-item v-if="loginMode === 'code'" prop="code">
          <el-input
              v-model="form.code"
              placeholder="请输入验证码"
              :prefix-icon="Message"
              maxlength="6"
              class="code-input"
          >
            <template #append>
              <el-button
                  :disabled="sendDisabled"
                  @click="sendCode"
                  class="send-btn"
              >
                {{ sendBtnText }}
              </el-button>
            </template>
          </el-input>
        </el-form-item>

        <!-- 登录按钮 -->
        <el-form-item>
          <el-button
              type="primary"
              class="login-btn"
              :loading="loading"
              @click="login"
          >
            登 录
          </el-button>
        </el-form-item>

        <!-- 底部链接 -->
        <div class="form-footer">
          <el-link type="primary" @click="router.push('/register')">
            注册新账号
          </el-link>
          <el-link type="info" @click="forgotPassword">
            忘记密码？
          </el-link>
        </div>
      </el-form>
    </div>

    <p class="copyright">© 2025 慧医科技 版权所有</p>
  </div>
</template>

<script setup>
import { reactive, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Message, Plus } from '@element-plus/icons-vue'
import request from '@/utils/request'
import { setToken } from '@/utils/auth'

const router = useRouter()
const formRef = ref()
const loading = ref(false)
const loginMode = ref('password') // 'password' 或 'code'

const sendDisabled = ref(false)
const countdown = ref(0)
let sendTimer = null

const form = reactive({
  account: '',   // 用户名或手机号
  password: '',
  code: ''
})

// 动态校验规则
const rules = computed(() => {
  const baseRules = {
    account: [
      { required: true, message: '请输入用户名或手机号', trigger: 'blur' }
    ]
  }
  if (loginMode.value === 'password') {
    baseRules.password = [
      { required: true, message: '请输入密码', trigger: 'blur' }
    ]
  } else {
    // 验证码模式：account 必须是合法手机号
    baseRules.account.push(
        { pattern: /^1[3-9]\d{9}$/, message: '请输入手机号', trigger: 'blur' }
    )
    baseRules.code = [
      { required: true, message: '请输入验证码', trigger: 'blur' },
      { len: 6, message: '验证码为6位数字', trigger: 'blur' }
    ]
  }
  return baseRules
})

const sendBtnText = computed(() => {
  if (sendDisabled) {
    return countdown.value > 0 ? `${countdown.value}秒后重试` : '重新发送'
  }
  return '获取验证码'
})

// 清除定时器
function clearTimer() {
  if (sendTimer) {
    clearInterval(sendTimer)
    sendTimer = null
  }
}

// 发送验证码
async function sendCode() {
  // 直接使用 account 字段，它必须是手机号（已在 rules 中校验）
  const phonePattern = /^1[3-9]\d{9}$/
  if (!phonePattern.test(form.account)) {
    ElMessage.warning('请输入正确的手机号')
    return
  }
  try {
    await request.post('/auth/send-code', null, {
      params: { phone: form.account, type: 'login' }
    })
    ElMessage.success('验证码已发送')
    sendDisabled.value = true
    countdown.value = 60
    clearTimer()
    sendTimer = setInterval(() => {
      countdown.value--
      if (countdown.value <= 0) {
        clearTimer()
        sendDisabled.value = false
      }
    }, 1000)
  } catch {
    // 错误已在拦截器处理
  }
}

// 登录
async function login() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    let res
    if (loginMode.value === 'code') {
      // 验证码登录
      res = await request.post('/auth/code-login', null, {
        params: { account: form.account, code: form.code }
      })
    } else {
      // 密码登录：传递 account 字段，后端自动识别
      res = await request.post('/auth/login', {
        account: form.account,
        password: form.password
      })
    }
    // 在 Login.vue 登录成功后
    setToken(res.data.token)
    localStorage.setItem('userRole', res.data.role)  // 保存角色
    localStorage.setItem('userlevel', res.data.level)
    ElMessage.success('登录成功')
    await router.push('/dashboard')
  } catch {
    // 错误已由拦截器处理
  } finally {
    loading.value = false
  }
}

function forgotPassword() {
  ElMessage.info('请联系管理员重置密码')
}
</script>

<style scoped>
/* 整体容器：全屏居中 */
.login-wrapper {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%);
  position: relative;
  overflow: hidden;
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

/* 背景装饰圆形 */
.bg-decoration .circle {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
  z-index: 1;
}
.circle-1 {
  width: 400px;
  height: 400px;
  top: -150px;
  right: -100px;
}
.circle-2 {
  width: 300px;
  height: 300px;
  bottom: -80px;
  left: -80px;
}
.circle-3 {
  width: 200px;
  height: 200px;
  top: 60%;
  left: 70%;
}

/* 登录卡片 */
.login-card {
  width: 420px;
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(12px);
  border-radius: 16px;
  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.3);
  padding: 48px 40px 40px;
  z-index: 2;
  animation: fadeInUp 0.6s ease-out;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 卡片头部 */
.card-header {
  text-align: center;
  margin-bottom: 36px;
}
.brand-icon {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  width: 72px;
  height: 72px;
  background: linear-gradient(135deg, #1677ff, #0958d9);
  border-radius: 20px;
  color: #fff;
  box-shadow: 0 8px 20px rgba(22, 119, 255, 0.4);
  margin-bottom: 20px;
}
.brand-name {
  font-size: 26px;
  font-weight: 600;
  color: #1a1a2e;
  margin: 0 0 8px;
}
.brand-desc {
  font-size: 14px;
  color: #666;
  margin: 0;
}

/* 表单 */
.login-form {
  margin-top: 10px;
}

/* 输入框定制 */
:deep(.el-input__wrapper) {
  border-radius: 10px;
  box-shadow: 0 0 0 1px #e0e6ed;
  padding: 2px 14px;
}
:deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px #1677ff;
}
:deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px #1677ff, 0 0 0 3px rgba(22, 119, 255, 0.12);
}

/* 登录按钮 */
.login-btn {
  width: 100%;
  height: 48px;
  font-size: 16px;
  letter-spacing: 4px;
  border-radius: 10px;
  background: linear-gradient(135deg, #1677ff, #0958d9);
  border: none;
  transition: transform 0.2s, box-shadow 0.2s;
}
.login-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 18px rgba(22, 119, 255, 0.4);
}
.login-btn:active {
  transform: translateY(0);
}

/* 底部链接 */
.form-footer {
  display: flex;
  justify-content: space-between;
  margin-top: 8px;
}

/* 版权文字 */
.copyright {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  color: rgba(255, 255, 255, 0.5);
  font-size: 13px;
  z-index: 2;
  white-space: nowrap;
}
</style>