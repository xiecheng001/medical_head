<template>
  <div class="logs-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span class="title">操作日志</span>
        </div>
      </template>

      <!-- 搜索栏 -->
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="操作人">
          <el-input v-model="searchForm.operator" placeholder="用户名" clearable />
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker
              v-model="searchForm.timeRange"
              type="datetimerange"
              range-separator="至"
              start-placeholder="开始时间"
              end-placeholder="结束时间"
              value-format="YYYY-MM-DD HH:mm:ss"
              :default-time="[new Date(2000,1,1,0,0,0), new Date(2000,1,1,23,59,59)]"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">查询</el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>

      <!-- 日志表格 -->
      <el-table :data="logs" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="operator" label="操作人" width="120" />
        <el-table-column prop="action" label="操作描述" min-width="200" show-overflow-tooltip />
        <el-table-column prop="ip" label="IP地址" width="140" />
        <el-table-column prop="createTime" label="操作时间" width="180">
          <template #default="{ row }">
            {{ formatTime(row.createTime) }}
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-wrapper">
        <el-pagination
            v-model:current-page="pagination.page"
            v-model:page-size="pagination.size"
            :page-sizes="[10, 20, 50, 100]"
            :total="pagination.total"
            layout="total, sizes, prev, pager, next, jumper"
            @size-change="handleSizeChange"
            @current-change="handlePageChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import request from '@/utils/request'
import dayjs from 'dayjs'

const loading = ref(false)
const logs = ref([])

// 搜索条件
const searchForm = reactive({
  operator: '',
  timeRange: []
})

// 分页参数
const pagination = reactive({
  page: 1,
  size: 10,
  total: 0
})

// 加载日志列表
async function loadLogs() {
  loading.value = true
  try {
    const params = {
      page: pagination.page - 1, // 后端通常从 0 开始
      size: pagination.size,
      operator: searchForm.operator || undefined,
      startTime: searchForm.timeRange?.[0] || undefined,
      endTime: searchForm.timeRange?.[1] || undefined
    }

    const res = await request.get('/admin/logs', { params })

    // 假设后端返回分页数据，格式为 { data: { content: [...], totalElements: 100 } }
    if (res.data) {
      logs.value = res.data.content || []
      pagination.total = res.data.totalElements || 0
    } else {
      logs.value = []
      pagination.total = 0
    }
  } catch (e) {
    console.error('获取日志失败', e)
  } finally {
    loading.value = false
  }
}

// 查询按钮
function handleSearch() {
  pagination.page = 1
  loadLogs()
}

// 重置按钮
function handleReset() {
  searchForm.operator = ''
  searchForm.timeRange = []
  pagination.page = 1
  loadLogs()
}

// 分页变化
function handlePageChange(val) {
  pagination.page = val
  loadLogs()
}

function handleSizeChange(val) {
  pagination.size = val
  pagination.page = 1
  loadLogs()
}

// 格式化时间
function formatTime(time) {
  return dayjs(time).format('YYYY-MM-DD HH:mm:ss')
}

onMounted(() => {
  loadLogs()
})
</script>

<style scoped>
.logs-page {
  padding: 20px;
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
.search-form {
  margin-bottom: 20px;
}
.pagination-wrapper {
  display: flex;
  justify-content: center;
  margin-top: 20px;
}
</style>