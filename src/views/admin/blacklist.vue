<script setup>

</script>

<template>
  <div>
    <el-form :inline="true">
      <el-form-item>
        <el-input v-model="newPhone" placeholder="手机号" />
      </el-form-item>
      <el-form-item>
        <el-select v-model="newType" placeholder="类型">
          <el-option label="医生" value="DOCTOR" />
          <el-option label="患者" value="PATIENT" />
          <el-option label="药品" value="DRUG" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-input v-model="newReason" placeholder="原因" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="addBlacklist">添加</el-button>
      </el-form-item>
    </el-form>
    <el-table :data="list">
      <el-table-column prop="phone" label="手机号" />
      <el-table-column prop="type" label="类型" />
      <el-table-column prop="reason" label="原因" />
      <el-table-column label="操作">
        <template #default="{row}">
          <el-button type="danger" @click="remove(row.id)">移除</el-button>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '@/utils/request'

const list = ref([])
const newPhone = ref('')
const newReason = ref('')
const newType = ref('PATIENT')

onMounted(async () => {
  const res = await request.get('/admin/blacklist')
  list.value = res.data
})

async function addBlacklist() {
  await request.post('/admin/blacklist/add', null, {
    params: { phone: newPhone.value, reason: newReason.value, type: newType.value }
  })
  newPhone.value = ''
  newReason.value = ''
  const res = await request.get('/admin/blacklist')
  list.value = res.data
}

async function remove(id) {
  await request.delete(`/admin/blacklist/${id}`)
  list.value = list.value.filter(i => i.id !== id)
}
</script>

<style scoped>

</style>