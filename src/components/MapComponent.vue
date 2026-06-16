<template>
  <div class="map-wrapper">
    <div class="sidebar">
      <h2>Локації маршруту 🧭</h2>
      
      <div class="filter-container">
        <label class="filter-label">Фільтр пам'яток:</label>
        <div class="filter-buttons">
          <button @click="activeFilter = 'all'" :class="{ active: activeFilter === 'all' }">Усі</button>
          <button @click="activeFilter = 'available'" :class="{ active: activeFilter === 'available' }">Доступні</button>
          <button @click="activeFilter = 'cooldown'" :class="{ active: activeFilter === 'cooldown' }">Кулдаун ⏳</button>
        </div>
      </div>

      <div class="info-box">
        <p>Клікніть на маркер на карті, щоб відкрити квест локації.</p>
        <p style="font-size: 0.8rem; color: #38bdf8; margin: 5px 0 0 0;">Відображено локацій: {{ filteredLocations.length }}</p>
      </div>
    </div>

    <div id="map" class="real-map"></div>

    <div v-if="selectedLocation" class="quest-panel">
      <h3>{{ selectedLocation.name }}</h3>
      <p class="skill-badge">Ваш рівень: {{ currentSkill }}</p>
      
      <div v-if="activeQuest" class="quest-body">
        <p class="question-text">{{ activeQuest.question }}</p>
        <div class="options-list">
          <button 
            v-for="(option, idx) in activeQuest.options" 
            :key="idx"
            @click="submitAnswer(idx)"
            class="option-btn"
          >
            {{ option }}
          </button>
        </div>
      </div>
      <div v-else>
        <p class="error-text">Квест для цієї локації завантажується або не знайдено.</p>
      </div>
      <button @click="selectedLocation = null" class="close-panel-btn">Закрити панель</button>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, onMounted, ref, computed, watch } from 'vue'
import { useStore } from 'vuex'
import L from 'leaflet'

export default defineComponent({
  name: 'MapComponent',
  setup() {
    const store = useStore()
    const selectedLocation = ref<any>(null)
    const activeFilter = ref<'all' | 'available' | 'cooldown'>('all') // Стейт активного фільтра
    let map: L.Map | null = null
    const markersLayer = L.layerGroup()

    const locations = computed(() => store.state.locations || [])
    const currentSkill = computed(() => store.state.userSkillLevel || 'Новачок')
    const completedLocations = computed(() => store.state.completedLocations || [])

    // РОЗУМНА ФІЛЬТРАЦІЯ НА ОСНОВІ ОБРАНОГО РЕЖИМУ
    const filteredLocations = computed(() => {
      if (activeFilter.value === 'available') {
        return locations.value.filter((loc: any) => !completedLocations.value.includes(loc.id))
      }
      if (activeFilter.value === 'cooldown') {
        return locations.value.filter((loc: any) => completedLocations.value.includes(loc.id))
      }
      return locations.value
    })

    // ФІКС: Отримуємо квест, який було динамічно записано в куллдаун-стейт стору
    const activeQuest = computed(() => {
      if (!selectedLocation.value) return null
      return store.state.currentActiveQuests[selectedLocation.value.id] || null
    })

    const blueIcon = L.icon({
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41]
    })

    const greenIcon = L.icon({
      iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
      shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
      shadowSize: [41, 41]
    })

    const renderMarkers = () => {
      if (!map) return
      markersLayer.clearLayers()

      filteredLocations.value.forEach((loc: any) => {
        const isCompleted = completedLocations.value.includes(loc.id)

        const marker = L.marker(loc.coordinates, {
          icon: isCompleted ? greenIcon : blueIcon
        })

        // ФІКС КЛІКУ: Асинхронно викликаємо екшн для підготовки питання перед рендером панелі
        marker.on('click', async () => {
          selectedLocation.value = loc
          await store.dispatch('getOrGenerateQuest', loc.id)
        })

        markersLayer.addLayer(marker)
      })
    }

    onMounted(() => {
      map = L.map('map').setView([50.4501, 30.5234], 13)

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map)

      markersLayer.addTo(map)
      renderMarkers()
    })

    // Слідкуємо за зміною списку завершених локацій або зміною кнопок фільтрації
    watch([completedLocations, filteredLocations], () => {
      renderMarkers()
    }, { deep: true })

    const submitAnswer = async (selectedOptionIdx: number) => {
      if (!selectedLocation.value) return

      await store.dispatch('checkAnswer', {
        locationId: selectedLocation.value.id,
        selectedOptionIdx
      })
      
      selectedLocation.value = null
    }

    return {
      selectedLocation,
      currentSkill,
      activeQuest,
      submitAnswer,
      activeFilter,
      filteredLocations
    }
  }
})
</script>

<style scoped>
.map-wrapper {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
}

.sidebar {
  width: 300px;
  background-color: #111827;
  border-right: 1px solid #374151;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 15px;
  box-sizing: border-box;
  z-index: 5;
}

.sidebar h2 {
  font-size: 1.3rem;
  margin: 0;
  color: #ffffff;
}

/* ОНОВЛЕНІ СТИЛІ ДЛЯ СУПЕР-ФІЛЬТРА */
.filter-container {
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: #1f2937;
  padding: 12px;
  border-radius: 8px;
  border: 1px solid #374151;
}
.filter-label {
  font-size: 0.8rem;
  color: #9ca3af;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.filter-buttons {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.filter-buttons button {
  background: #111827;
  border: 1px solid #374151;
  color: #9ca3af;
  padding: 8px 12px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.9rem;
  font-weight: 500;
  transition: all 0.2s;
  text-align: left;
}
.filter-buttons button:hover {
  background: #374151;
  color: #ffffff;
}
.filter-buttons button.active {
  background: #059669;
  color: #ffffff;
  border-color: #10b981;
}

.info-box {
  background-color: #1f2937;
  border: 1px solid #374151;
  padding: 15px;
  border-radius: 8px;
  color: #9ca3af;
  font-size: 0.95rem;
  line-height: 1.4;
}

.real-map {
  flex: 1;
  height: 100%;
  z-index: 1;
}

.quest-panel {
  position: absolute;
  top: 20px;
  right: 20px;
  width: 350px;
  background: #1f2937;
  border: 1px solid #374151;
  border-radius: 12px;
  padding: 20px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.5);
  z-index: 10;
  display: flex;
  flex-direction: column;
  gap: 12px;
  color: #ffffff;
}

.quest-panel h3 {
  margin: 0;
  color: #38bdf8;
  font-size: 1.2rem;
}

.skill-badge {
  background: #1e3a8a;
  color: #93c5fd;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 0.85rem;
  font-weight: bold;
  align-self: flex-start;
  margin: 0;
}

.question-text {
  font-size: 1rem;
  font-weight: 500;
  color: #e5e7eb;
  margin: 10px 0;
}

.options-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.option-btn {
  background: #111827;
  border: 1px solid #374151;
  padding: 12px;
  border-radius: 8px;
  cursor: pointer;
  text-align: left;
  font-size: 0.95rem;
  color: #ffffff;
  transition: all 0.2s;
}

.option-btn:hover {
  background: #374151;
  border-color: #4b5563;
}

.close-panel-btn {
  background: transparent;
  border: none;
  color: #9ca3af;
  cursor: pointer;
  margin-top: 10px;
  font-size: 0.9rem;
  text-decoration: underline;
}

.close-panel-btn:hover {
  color: #ffffff;
}

.error-text {
  color: #ef4444;
  font-size: 0.95rem;
}
</style>