<template>
  <div class="profile-layout">
    
    <div class="left-cooldown-column">
      <div class="history-card">
        <h3>Відвідані локації на етапі перезавантаження 🗺️</h3>
        <div v-if="completedLocations && completedLocations.length > 0" class="leaderboard-list">
          <div v-for="locId in completedLocations" :key="locId" class="location-item dynamic-cooldown">
            <span class="loc-icon">⏳</span>
            <div class="loc-info">
              <h4>{{ getLocationName(locId) }}</h4>
              <p class="cooldown-text">Отримано +10 XP. До нового запитання: <strong class="timer-countdown">{{ getRemainingTimeStr(locId) }}</strong></p>
            </div>
          </div>
        </div>
        <div v-else class="empty-state">
          <p>Усі локації вільні! Ви можете пройти квести на карті.</p>
          <router-link to="/" class="go-to-map-btn">Перейти до карти</router-link>
        </div>
      </div>
    </div>

    <div class="main-profile-column">
      <div class="profile-card">
        <div class="avatar-section">
          <div class="avatar">
            <span v-if="isFemale(currentUserGender)">👩‍💻</span>
            <span v-else>👨‍💻</span>
          </div>
          <h2>Профіль мандрівника: {{ currentUsername }}</h2>
          <p class="subtitle">«MetaTour Guide»</p>
        </div>
        
        <hr class="divider" />

        <div class="stats-grid">
          <div class="stat-box">
            <span class="stat-label">Рівень системи:</span>
            <span class="stat-value badge-level">{{ currentSkill }}</span>
          </div>
          <div class="stat-box">
            <span class="stat-label">Прогрес:</span>
            <span class="stat-value badge-xp">{{ totalScore }} XP</span>
          </div>
          <div class="stat-box full-width-stat">
            <span class="stat-label">🎯 Точність відповідей системи:</span>
            <span class="stat-value" :style="{ color: accuracyColor }">{{ accuracyPercentage }}%</span>
            <span style="font-size: 0.75rem; color: #9ca3af; margin-top: 2px;">
              Правильно: {{ correctCount }} з {{ totalAttemptsCount }} спроб
            </span>
          </div>
        </div>

        <div class="progress-section">
          <div class="progress-labels">
            <span>Прогрес маршруту</span>
            <span>{{ progressPercentage }}%</span>
          </div>
          <div class="progress-bar-bg">
            <div class="progress-bar-fill" :style="{ width: progressPercentage + '%' }"></div>
          </div>
        </div>

        <div class="certificate-section" v-if="currentSkill === 'Експерт'">
          <div class="cert-banner">
            <span>🏆 Вітаємо! Ви відкрили статус Експерта історичних квестів!</span>
            <button @click="generatePDF" class="download-cert-btn">Завантажити сертифікат PDF</button>
          </div>
        </div>

        <div class="logout-section">
          <button @click="handleLogout" class="logout-btn">Вийти з акаунту</button>
        </div>
      </div>
    </div>

    <div class="leaderboard-column">
      <div class="leaderboard-card">
        <h3>Рейтинг користувачів 🏆</h3>
        <p class="leaderboard-sub">Найкращі дослідники історичних пам'яток</p>
        
        <div class="filter-section">
          <input 
            v-model="searchQuery" 
            type="text" 
            placeholder="Пошук дослідника за ім'ям..." 
            class="search-input"
          />
        </div>
        
        <div class="leaderboard-list">
          <div 
            v-for="(user, index) in filteredUsers" 
            :key="user.username" 
            :class="['leaderboard-item', { 'current-user-row': user.username === currentUsername }]"
          >
            <div class="rank-badge">
              <span v-if="index === 0">🥇</span>
              <span v-else-if="index === 1">🥈</span>
              <span v-else-if="index === 2">🥉</span>
              <span v-else class="rank-number">{{ index + 1 }}</span>
            </div>

            <div class="leader-avatar">
              <span v-if="isFemale(user.userGender)">👩‍💻</span>
              <span v-else>👨‍💻</span>
            </div>

            <div class="leader-info">
              <div class="leader-name">
                {{ user.username }}
                <span v-if="user.username === currentUsername" class="you-tag">(Ви)</span>
              </div>
              <div class="leader-level">{{ user.userSkillLevel || 'Новачок' }}</div>
            </div>

            <div class="leader-score">{{ user.totalScore || 0 }} XP</div>
          </div>
          
          <div v-if="filteredUsers.length === 0" class="empty-state">
            <p>Користувачів не знайдено...</p>
          </div>
        </div>
      </div>
    </div>

    <div v-if="toastMessage" :class="['custom-toast', toastType]">
      <span v-if="toastType === 'success'">✅</span>
      <span v-else>❌</span>
      {{ toastMessage }}
    </div>

  </div>
</template>

<script lang="ts">
import { defineComponent, computed, ref, onMounted, onUnmounted } from 'vue'
import { useStore } from 'vuex'
import { useRouter } from 'vue-router'
import { jsPDF } from 'jspdf'

export default defineComponent({
  name: 'ProfileView',
  setup() {
    const store = useStore()
    const router = useRouter()
    const searchQuery = ref('')
    const now = ref(Date.now())
    let timerInterval: any = null

    onMounted(() => {
      timerInterval = setInterval(() => {
        now.value = Date.now()
      }, 1000)
    })

    onUnmounted(() => {
      if (timerInterval) clearInterval(timerInterval)
    })

    const currentUsername = computed(() => store.state.username || 'Мандрівник')
    const currentUserGender = computed(() => store.state.userGender || '')
    const currentSkill = computed(() => store.state.userSkillLevel || 'Новачок')
    const totalScore = computed(() => store.state.totalScore || 0)
    const completedLocations = computed(() => store.state.completedLocations || [])
    
    const toastMessage = computed(() => store.state.toastMessage)
    const toastType = computed(() => store.state.toastType)

    // РОЗРАХУНОК ТОЧНОСТІ ВІДПОВІДЕЙ
    const activeUserRecord = computed(() => {
      return store.state.usersDatabase?.find((u: any) => u.username === currentUsername.value)
    })

    const correctCount = computed(() => activeUserRecord.value?.correctAnswers || 0)
    const totalAttemptsCount = computed(() => activeUserRecord.value?.totalAttempts || 0)

    const accuracyPercentage = computed(() => {
      if (totalAttemptsCount.value === 0) return 0
      return Math.round((correctCount.value / totalAttemptsCount.value) * 100)
    })

    // ДИНАМІЧНИЙ КОЛІР ДЛЯ UI/UX (Червоний -> Жовтий -> Зелений)
    const accuracyColor = computed(() => {
      const acc = accuracyPercentage.value
      if (acc >= 80) return '#10b981' // зелений
      if (acc >= 50) return '#f59e0b' // жовтий
      return '#ef4444' // червоний
    })

    const progressPercentage = computed(() => {
      const total = store.state.locations?.length || 0
      if (total === 0) return 0
      return Math.round((completedLocations.value.length / total) * 100)
    })

    const getLocationName = (id: number): string => {
      const loc = store.state.locations?.find((l: any) => l.id === id)
      return loc ? loc.name : `Локація №${id}`
    }

    const getRemainingTimeStr = (id: number): string => {
      const endTime = store.state.cooldowns[id]
      if (!endTime) return '00:00'
      const diff = endTime - now.value
      if (diff <= 0) return '00:00'

      const totalSeconds = Math.floor(diff / 1000)
      const minutes = Math.floor(totalSeconds / 60)
      const seconds = totalSeconds % 60
      return `${minutes < 10 ? '0' : ''}${minutes}:${seconds < 10 ? '0' : ''}${seconds}`
    }

    const filteredUsers = computed(() => {
      const users = store.state.usersDatabase || []
      const sorted = [...users].sort((a: any, b: any) => (b.totalScore || 0) - (a.totalScore || 0))
      if (!searchQuery.value.trim()) return sorted
      return sorted.filter((u: any) => u.username.toLowerCase().includes(searchQuery.value.toLowerCase()))
    })

    const isFemale = (gender: any): boolean => {
      if (!gender) return false
      const g = String(gender).toLowerCase().trim()
      return g === 'жіноча' || g === 'жінка' || g === 'female' || g === 'girl' || g === 'w'
    }

    const generatePDF = () => {
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
      doc.addFont('https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.1.66/fonts/Roboto/Roboto-Regular.ttf', 'Roboto', 'normal')
      doc.setFont('Roboto')

      doc.setDrawColor(56, 189, 248).setLineWidth(4).rect(10, 10, 277, 190)
      doc.setDrawColor(16, 185, 129).setLineWidth(1).rect(14, 14, 269, 182)
      
      doc.setTextColor(31, 41, 55).setFontSize(30).text('СЕРТИФІКАТ ПРО ЗАВЕРШЕННЯ МАРШРУТУ', 138, 50, { align: 'center' })
      doc.setFontSize(16).text('Цей сертифікат з гордістю вручається мета-мандрівнику', 138, 75, { align: 'center' })
      doc.setTextColor(16, 185, 129).setFontSize(28).text(currentUsername.value.toUpperCase(), 138, 95, { align: 'center' })
      
      doc.setTextColor(75, 85, 99).setFontSize(14).text('За успішне проходження всіх історичних інтерактивних квестів на платформі', 138, 120, { align: 'center' })
      doc.text('Тема проєкту: "MetaTour Guide"', 138, 130, { align: 'center' })
      
      doc.setTextColor(31, 41, 55).setFontSize(16)
      doc.text(`Здобутий статус: ${currentSkill.value.toUpperCase()}`, 40, 155)
      doc.text(`Загальний прогрес: ${totalScore.value} XP (Точність: ${accuracyPercentage.value}%)`, 40, 170)
      
      const formattedDate = new Date().toLocaleDateString('uk-UA')
      doc.text(`Дата: ${formattedDate}`, 170, 155)
      doc.text('Підпис: Комісія Київського MetaTour', 170, 170)
      
      doc.save(`MetaTour_Сертифікат_${currentUsername.value}.pdf`)
    }

    const handleLogout = async () => {
      try {
        await store.dispatch('logoutUser')
        router.push('/')
        setTimeout(() => { window.location.reload() }, 50)
      } catch (e) {
        localStorage.removeItem('metatour_active_user')
        window.location.href = '/'
      }
    }

    return {
      currentUsername,
      currentUserGender,
      currentSkill,
      totalScore,
      completedLocations,
      progressPercentage,
      searchQuery,
      filteredUsers,
      toastMessage,
      toastType,
      isFemale,
      getLocationName,
      getRemainingTimeStr,
      generatePDF,
      handleLogout,
      correctCount,
      totalAttemptsCount,
      accuracyPercentage,
      accuracyColor
    }
  }
})
</script>

<style scoped>
.profile-layout { max-width: 1400px; margin: 40px auto; padding: 0 20px; display: flex; gap: 25px; color: #ffffff; box-sizing: border-box; }
.left-cooldown-column { flex: 1; min-width: 320px; }
.main-profile-column { flex: 1.2; min-width: 350px; }
.leaderboard-column { flex: 1; min-width: 320px; }

.profile-card, .history-card, .leaderboard-card { background-color: #1f2937; border: 1px solid #374151; border-radius: 12px; padding: 25px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); height: 100%; box-sizing: border-box; }
.avatar-section { text-align: center; display: flex; flex-direction: column; align-items: center; gap: 10px; }
.avatar { font-size: 3.5rem; background: #374151; width: 90px; height: 90px; display: flex; align-items: center; justify-content: center; border-radius: 50%; border: 2px solid #38bdf8; }
.avatar-section h2 { margin: 10px 0 0 0; font-size: 1.4rem; }
.subtitle { margin: 0; color: #9ca3af; font-size: 0.9rem; }
.divider { border: 0; height: 1px; background: #374151; margin: 25px 0; }

/* СІТКА СТАТИСТИКИ СТАТУСУ */
.stats-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 25px; }
.stat-box { background-color: #111827; border: 1px solid #374151; border-radius: 8px; padding: 15px; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.full-width-stat { grid-column: span 2; } /* Картка точності займає всю ширину */

.stat-label { color: #9ca3af; font-size: 0.85rem; text-align: center; }
.stat-value { font-size: 1.2rem; font-weight: bold; }
.badge-level { color: #38bdf8; }
.badge-xp { color: #10b981; }

.progress-section { display: flex; flex-direction: column; gap: 8px; margin-bottom: 15px; }
.progress-labels { display: flex; justify-content: space-between; color: #9ca3af; font-size: 0.85rem; }
.progress-bar-bg { background-color: #111827; border-radius: 8px; height: 14px; width: 100%; overflow: hidden; border: 1px solid #374151; }
.progress-bar-fill { background: linear-gradient(90deg, #059669 0%, #10b981 100%); height: 100%; border-radius: 8px; transition: width 0.4s ease-out; }

.certificate-section { margin-top: 20px; background: linear-gradient(135deg, rgba(16, 185, 129, 0.15) 0%, rgba(5, 150, 105, 0.3) 100%); border: 1px solid #10b981; border-radius: 8px; padding: 15px; }
.cert-banner { display: flex; flex-direction: column; align-items: center; gap: 12px; text-align: center; font-size: 0.95rem; font-weight: 500; }
.download-cert-btn { background-color: #10b981; color: white; border: none; padding: 10px 20px; border-radius: 6px; font-weight: bold; cursor: pointer; transition: background 0.2s, transform 0.1s; width: 100%; }
.download-cert-btn:hover { background-color: #059669; }

.logout-section { margin-top: 25px; text-align: right; }
.logout-btn { background-color: #ef4444; color: white; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-size: 0.9rem; }
.logout-btn:hover { background-color: #dc2626; }
.history-card h3, .leaderboard-card h3 { margin-top: 0; margin-bottom: 5px; font-size: 1.2rem; color: #38bdf8; }
.leaderboard-sub { color: #9ca3af; font-size: 0.85rem; margin: 0 0 20px 0; }

.filter-section { margin-bottom: 15px; }
.search-input { width: 100%; padding: 10px 14px; background-color: #111827; border: 1px solid #374151; border-radius: 8px; color: white; font-size: 0.9rem; box-sizing: border-box; }

.leaderboard-list { display: flex; flex-direction: column; gap: 10px; max-height: 500px; overflow-y: auto; }
.location-item { display: flex; align-items: center; gap: 12px; background-color: #111827; border: 1px solid #374151; border-radius: 8px; padding: 12px; }
.location-item.dynamic-cooldown { border-color: #f59e0b; background: linear-gradient(90deg, rgba(245, 158, 11, 0.05) 0%, #111827 100%); }
.timer-countdown { color: #f59e0b; font-family: monospace; font-size: 1rem; }
.loc-icon { font-size: 1.3rem; }
.loc-info h4 { margin: 0 0 2px 0; font-size: 0.95rem; color: #ffffff; }
.loc-info p { margin: 0; font-size: 0.8rem; color: #9ca3af; }
.empty-state { text-align: center; color: #9ca3af; padding: 15px 0; display: flex; flex-direction: column; align-items: center; gap: 12px; }
.go-to-map-btn { background-color: #2563eb; color: white; text-decoration: none; padding: 8px 16px; border-radius: 6px; font-size: 0.9rem; }

.leaderboard-item { display: flex; align-items: center; background-color: #111827; border: 1px solid #374151; padding: 12px; border-radius: 8px; gap: 12px; }
.leaderboard-item.current-user-row { border: 1px solid #10b981 !important; background: linear-gradient(90deg, rgba(5, 150, 105, 0.1) 0%, #1f2937 100%); }
.you-tag { color: #10b981; font-size: 0.8rem; font-weight: bold; }
.rank-badge { width: 25px; display: flex; justify-content: center; }
.rank-number { background-color: #374151; color: #9ca3af; width: 20px; height: 20px; border-radius: 50%; font-size: 0.75rem; display: flex; align-items: center; justify-content: center; }
.leader-avatar { font-size: 1.3rem; }
.leader-info { flex: 1; }
.leader-name { font-weight: 600; font-size: 0.9rem; }
.leader-level { font-size: 0.75rem; color: #9ca3af; }
.leader-score { font-weight: bold; color: #10b981; font-size: 0.9rem; }

.custom-toast { position: fixed; bottom: 25px; right: 25px; z-index: 9999; padding: 14px 24px; border-radius: 8px; color: white; font-weight: 500; box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.3), 0 4px 6px -2px rgba(0, 0, 0, 0.15); display: flex; align-items: center; gap: 10px; animation: slideIn 0.3s ease-out; }
.custom-toast.success { background-color: #10b981; border: 1px solid #059669; }
.custom-toast.error { background-color: #ef4444; border: 1px solid #dc2626; }

@keyframes slideIn { from { transform: translateY(100px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
@media (max-width: 1100px) { .profile-layout { flex-direction: column; } .left-cooldown-column, .main-profile-column, .leaderboard-column { width: 100%; min-width: unset; } }
</style>