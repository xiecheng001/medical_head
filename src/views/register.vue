<template>
  <div class="register-wrapper">
    <!-- 背景装饰 -->
    <div class="bg-decoration">
      <div class="circle circle-1"></div>
      <div class="circle circle-2"></div>
    </div>

    <div class="register-card">
      <div class="card-header">
        <div class="brand-icon">
          <el-icon :size="36"><Plus /></el-icon>
        </div>
        <h2>创建账号</h2>
        <p class="subtitle">注册慧医管理平台</p>
      </div>

      <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          size="large"
          label-position="top"
          @submit.prevent="handleRegister"
      >
        <!-- 角色选择 -->
        <el-form-item label="注册身份" prop="role">
          <el-radio-group v-model="form.role" @change="onRoleChange">
            <el-radio label="ROLE_PATIENT">患者</el-radio>
            <el-radio label="ROLE_DOCTOR">医生</el-radio>
          </el-radio-group>
        </el-form-item>

        <!-- 基础信息 -->
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="用户名" prop="name">
              <el-input v-model="form.name" placeholder="用于登录" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="真实姓名" prop="realName">
              <el-input v-model="form.realName" placeholder="请输入真实姓名" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="身份证号" prop="idCard">
          <el-input v-model="form.idCard" placeholder="18位身份证号" maxlength="18" />
        </el-form-item>

        <el-form-item label="手机号" prop="phone">
          <el-input v-model="form.phone" placeholder="11位手机号" maxlength="11" />
        </el-form-item>

        <!-- 医生专属字段 -->
        <template v-if="form.role === 'ROLE_DOCTOR'">
          <el-form-item label="执业证书编号" prop="certificateNo">
            <el-input v-model="form.certificateNo" placeholder="医师执业证书编号" />
          </el-form-item>
          <el-form-item label="证书照片">
            <el-upload
                action="#"
                :auto-upload="false"
                :on-change="handleCertUpload"
                list-type="picture-card"
                :limit="3"
            >
              <el-icon><Plus /></el-icon>
              <template #tip>
                <div class="upload-tip">上传执业证书照片（可选，最多3张）</div>
              </template>
            </el-upload>
          </el-form-item>
        </template>

        <!-- 验证码 -->
        <el-form-item label="验证码" prop="code">
          <el-input v-model="form.code" placeholder="6位验证码" maxlength="6">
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

        <!-- 密码 -->
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="密码" prop="password">
              <el-input v-model="form.password" type="password" placeholder="6-20位" show-password />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="确认密码" prop="confirmPassword">
              <el-input v-model="form.confirmPassword" type="password" placeholder="再次输入密码" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item>
          <el-button
              type="primary"
              class="register-btn"
              :loading="loading"
              @click="handleRegister"
          >
            注 册
          </el-button>
        </el-form-item>

        <div class="form-footer">
          已有账号？
          <el-link type="primary" @click="$router.push('/login')">立即登录</el-link>
        </div>
      </el-form>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import request from '@/utils/request'

const router = useRouter()
const formRef = ref()
const loading = ref(false)
const sendDisabled = ref(false)
const countdown = ref(0)
let sendTimer = null

const form = reactive({
  role: 'ROLE_PATIENT',
  name: '',
  realName: '',
  idCard: '',
  phone: '',
  code: '',
  password: '',
  confirmPassword: '',
  certificateNo: '',
  certificateImages: '' // 逗号分隔的路径（本例中仅演示上传，未真正上传至服务器）
})

const rules = computed(() => {
  const baseRules = {
    role: [{ required: true, message: '请选择身份', trigger: 'change' }],
    name: [
      { required: true, message: '请输入用户名', trigger: 'blur' },
      { min: 2, max: 20, message: '长度2-20位', trigger: 'blur' }
    ],
    realName: [{ required: true, message: '请输入真实姓名', trigger: 'blur' }],
    idCard: [
      { required: true, message: '请输入身份证号', trigger: 'blur' },
      { pattern: /^\d{17}[\dXx]$/, message: '身份证号格式不正确', trigger: 'blur' }
    ],
    phone: [
      { required: true, message: '请输入手机号', trigger: 'blur' },
      { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确', trigger: 'blur' }
    ],
    code: [
      { required: true, message: '请输入验证码', trigger: 'blur' },
      { len: 6, message: '验证码为6位', trigger: 'blur' }
    ],
    password: [
      { required: true, message: '请输入密码', trigger: 'blur' },
      { min: 6, max: 20, message: '密码长度6-20位', trigger: 'blur' }
    ],
    confirmPassword: [
      { required: true, message: '请确认密码', trigger: 'blur' },
      { validator: (rule, value, callback) => {
          if (value !== form.password) callback(new Error('两次密码不一致'))
          else callback()
        }, trigger: 'blur' }
    ]
  }
  if (form.role === 'ROLE_DOCTOR') {
    baseRules.certificateNo = [
      { required: true, message: '请输入执业证书编号', trigger: 'blur' }
    ]
  }
  return baseRules
})

const sendBtnText = computed(() => {
  if (sendDisabled) return countdown.value > 0 ? `${countdown.value}秒后重试` : '重新发送'
  return '获取验证码'
})

function onRoleChange() {
  // 清空医生专属字段（可选）
  form.certificateNo = ''
  form.certificateImages = ''
}

function handleCertUpload(file) {
  // 简化处理：仅用于演示，实际需上传至服务器获取路径
  ElMessage.info('证书上传功能需对接文件服务器')
}

function clearTimer() {
  if (sendTimer) {
    clearInterval(sendTimer)
    sendTimer = null
  }
}

async function sendCode() {
  if (!/^1[3-9]\d{9}$/.test(form.phone)) {
    ElMessage.warning('请输入正确的手机号')
    return
  }
  try {
    await request.post('/auth/send-code', null, {
      params: { phone: form.phone, type: 'register' }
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
    // 错误已由拦截器处理
  }
}

async function handleRegister() {
  if (!formRef.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  loading.value = true
  try {
    await request.post('/auth/register', form)
    ElMessage.success('注册成功，等待管理员审核')
    router.push('/login')
  } catch {
    // 错误已由拦截器处理
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.register-wrapper {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: var(--auth-bg, linear-gradient(135deg, #1e3c72 0%, #2a5298 100%));
  position: relative;
  overflow: auto;
  padding: 40px 0;
}

.bg-decoration .circle {
  position: absolute;
  border-radius: 50%;
  background: rgba(255,255,255,0.08);
}
.circle-1 { width: 300px; height: 300px; top: -80px; right: -80px; }
.circle-2 { width: 200px; height: 200px; bottom: -50px; left: -50px; }

.register-card {
  width: 580px;
  max-width: 90vw;
  background: rgba(255,255,255,0.92);
  backdrop-filter: blur(12px);
  border-radius: 16px;
  box-shadow: 0 20px 50px rgba(0,0,0,0.3);
  padding: 40px;
  z-index: 2;
}

.card-header {
  text-align: center;
  margin-bottom: 28px;
}
.brand-icon {
  display: inline-flex;
  justify-content: center;
  align-items: center;
  width: 56px;
  height: 56px;
  background: linear-gradient(135deg, #1677ff, #0958d9);
  border-radius: 16px;
  color: #fff;
  margin-bottom: 12px;
}
h2 {
  font-size: 24px;
  margin: 0 0 4px;
  color: #1a1a2e;
}
.subtitle {
  color: #666;
  margin: 0;
}

:deep(.el-form-item__label) {
  font-weight: 500;
  color: #333;
}

.register-btn {
  width: 100%;
  height: 48px;
  font-size: 16px;
  letter-spacing: 4px;
  border-radius: 10px;
  background: linear-gradient(135deg, #1677ff, #0958d9);
  border: none;
  margin-top: 8px;
}
.register-btn:hover {
  opacity: 0.92;
}

.form-footer {
  text-align: center;
  color: #666;
  margin-top: 16px;
}

.upload-tip {
  font-size: 12px;
  color: #999;
}
</style>