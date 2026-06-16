<template>
  <div id="app">
    <div v-if="!username" class="login-overlay">
      <div class="login-modal">
        <h2>Вхід до MetaTour Guide 🌍</h2>
        <p>Введіть логін та пароль. Якщо акаунт новий, система створить його автоматично.</p>
        
        <form @submit.prevent="handleAuth" class="login-form">
          <div class="input-group">
            <label>Логін (Ім'я користувача):</label>
            <input v-model="authForm.username" type="text" placeholder="Введіть ваш логін" required />
          </div>

          <div class="input-group">
            <label>Пароль:</label>
            <input v-model="authForm.password" type="password" placeholder="Введіть ваш пароль" required />
          </div>

          <div class="input-group">
            <label>Ваша стать (для аватара):</label>
            <select v-model="authForm.gender">
              <option value="male">👨 Хлопець</option>
              <option value="female">👩 Дівчина</option>
            </select>
          </div>

          <button type="submit" class="submit-profile-btn">Увійти / Зареєструватися</button>
        </form>
      </div>
    </div>

    <template v-else>
      <header class="main-header">
        <div class="logo">MetaTour Guide 🌍</div>
        <nav class="navigation">
          <router-link to="/" class="nav-btn">🗺️ Карта</router-link>
          <router-link to="/profile" class="nav-btn">🎓 Особистий кабінет</router-link>
        </nav>
        <div class="user-stats">
          <span class="user-greeting">Вітаємо, <strong>{{ username }}</strong>!</span>
          <span class="difficulty-label">Складність: <strong>{{ userSkillLevel }}</strong></span>
          <span class="score-badge">{{ totalScore }} XP</span>
        </div>
      </header>

      <main class="content">
        <router-view />
      </main>
    </template>

    <div v-if="toastMessage" :class="['toast-notification', toastType]">
      <span class="toast-icon">{{ toastType === 'success' ? '✅' : '⚠️' }}</span>
      <span class="toast-text">{{ toastMessage }}</span>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref, computed } from 'vue'
import { onMounted } from 'vue'
import { useStore } from 'vuex'
import { useRouter } from 'vue-router'

export default defineComponent({
  name: 'App',
  setup() {
    const store = useStore()
    const router = useRouter()

    const authForm = ref({
      username: '',
      password: '',
      gender: 'male'
    })

    onMounted(() => {
      // Запускаємо перевірку та фонові таймери кулдаунів після перезавантаження сторінки
      store.dispatch('initCooldownTimers')
    })

    // Дивимося безпосередньо на state.username, який мутація CLEAR_SESSION робить null
    const username = computed(() => store.state.username || localStorage.getItem('metatour_active_user') || null)
    
    const userSkillLevel = computed(() => store.state.userSkillLevel || 'Новачок')
    const totalScore = computed(() => store.state.totalScore || 0)
    
    const toastMessage = computed(() => store.state.toastMessage)
    const toastType = computed(() => store.state.toastType)

    const handleAuth = async () => {
      if (!authForm.value.username.trim() || !authForm.value.password) return

      await store.dispatch('authenticateUser', {
        username: authForm.value.username.trim(),
        passwordHash: authForm.value.password,
        userGender: authForm.value.gender
      })

      authForm.value.username = ''
      authForm.value.password = ''
      
      router.push('/')
    }

    return {
      username,
      userSkillLevel,
      totalScore,
      authForm,
      toastMessage,
      toastType,
      handleAuth
    }
  }
})
</script>

<style>
body { margin: 0; font-family: 'Segoe UI', Roboto, sans-serif; background-color: #1a1a1a; color: #ffffff; }
#app { display: flex; flex-direction: column; height: 100vh; position: relative; }

.login-overlay { position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; background-color: #111827; display: flex; justify-content: center; align-items: center; z-index: 999; }
.login-modal { background-color: #1f2937; border: 1px solid #374151; padding: 30px 40px; border-radius: 12px; width: 420px; box-shadow: 0 10px 25px rgba(0,0,0,0.5); text-align: center; }
.login-modal h2 { color: #38bdf8; margin: 0 0 8px 0; }
.login-modal p { color: #9ca3af; font-size: 0.9rem; margin-bottom: 24px; }
.login-form { display: flex; flex-direction: column; gap: 16px; text-align: left; }
.input-group { display: flex; flex-direction: column; gap: 6px; }
.input-group label { font-size: 0.85rem; color: #d1d5db; }
.input-group input, .input-group select { background-color: #111827; border: 1px solid #374151; color: white; padding: 10px; border-radius: 6px; font-size: 0.95rem; }

.submit-profile-btn { background-color: #059669; color: white; border: none; padding: 12px; font-size: 1rem; font-weight: bold; border-radius: 6px; cursor: pointer; margin-top: 5px; transition: background 0.2s; }
.submit-profile-btn:hover { background-color: #10b981; }

.main-header { display: flex; align-items: center; justify-content: space-between; background-color: #111827; padding: 0 20px; height: 60px; border-bottom: 1px solid #374151; }
.logo { font-size: 1.2rem; font-weight: bold; color: #38bdf8; }
.navigation { display: flex; gap: 15px; }
.nav-btn { color: #9ca3af; text-decoration: none; padding: 8px 16px; border-radius: 6px; }
.router-link-active { color: #ffffff; background-color: #059669 !important; }
.user-stats { display: flex; align-items: center; gap: 15px; font-size: 0.9rem; }
.score-badge { background-color: #2563eb; color: white; padding: 4px 10px; border-radius: 20px; font-weight: bold; }
.content { flex: 1; overflow: hidden; }

.toast-notification {
  position: fixed;
  top: 90px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 24px;
  border-radius: 8px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.4);
  z-index: 10000;
  min-width: 300px;
  font-weight: 500;
  animation: slideDownIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
}
.toast-notification.success { background-color: #065f46; border: 1px solid #059669; color: #a7f3d0; }
.toast-notification.error { background-color: #991b1b; border: 1px solid #dc2626; color: #fca5a5; }
.toast-icon { font-size: 1.2rem; }
.toast-text { font-size: 0.95rem; }

@keyframes slideDownIn {
  from { top: -50px; opacity: 0; }
  to { top: 90px; opacity: 1; }
}
</style>