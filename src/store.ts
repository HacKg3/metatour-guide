import { createStore } from 'vuex'
import SHA256 from 'crypto-js/sha256'

interface Quest {
  id: number
  question: string
  options: string[]
  correct: number
}

interface Location {
  id: number
  name: string
  coordinates: [number, number]
}

interface UserProfile {
  username: string
  passwordHash: string
  userGender: string
  userSkillLevel: string
  totalScore: number
  completedLocations: number[]
  correctAnswers: number
  totalAttempts: number
}

export interface State {
  username: string | null
  userGender: string | null
  userSkillLevel: string
  totalScore: number
  completedLocations: number[]
  usersDatabase: UserProfile[]
  locations: Location[]
  cooldowns: Record<number, number>
  toastMessage: string | null
  toastType: 'success' | 'error'
  currentActiveQuests: Record<number, Quest>
}

// РОЗШИРЕНИЙ ЛОКАЛЬНИЙ БАНК КВЕСТІВ (Розділений за рівнями складності)
const LOCAL_QUESTS_BANK: Record<string, Record<number, Quest[]>> = {
  'Новачок': {
    1: [
      { id: 101, question: 'У якому столітті були побудовані Золоті Ворота в Києві?', options: ['У XI столітті', 'У XIII столітті', 'У XV столітті', 'У IX столітті'], correct: 0 },
      { id: 102, question: 'За правління якого князя було зведено Золоті Ворота?', options: ['Володимир Великий', 'Ярослав Мудрий', 'Святослав Хоробрий', 'Юрій Долгорукий'], correct: 1 }
    ],
    2: [
      { id: 201, question: 'Який видатний князь заклав Софійський Собор?', options: ['Ярослав Мудрий', 'Володимир Мономах', 'Данило Галицький', 'Ігор Рюрикович'], correct: 0 },
      { id: 204, question: 'Який архітектурний стиль переважає у сучасному зовнішньому вигляді Софійського собору після його перебудови у XVII-XVIII століттях?', options: ['Українське бароко', 'Готика', 'Класицизм', 'Романський стиль'], correct: 0 }
    ],
    3: [
      { id: 301, question: 'Яка річка протікає поблизу Києво-Печерської Лаври?', options: ['Десна', 'Дніпро', 'Либідь', 'Почайна'], correct: 1 },
      { id: 304, question: 'Як називаються дві основні частини, на які ділиться територія Лаври?', options: ['Верхня і Нижня Лавра', 'Ближня і Дальня Лавра', 'Старе і Нове місто', 'Північна і Південна вежі'], correct: 0 }
    ],
    4: [
      { id: 401, question: 'Хто є головним архітектором (автором проєкту) Андріївської церкви?', options: ['Бартоломео Растреллі', 'Владислав Городецький', 'Іван Григорович-Барський', 'Йоган Шедель'], correct: 0 },
      { id: 404, question: 'На початку якого знаменитого узвозу розташована Андріївська церква?', options: ['Андріївський узвіз', 'Володимирський узвіз', 'Боричів Тік', 'Подільський узвіз'], correct: 0 }
    ],
    5: [
      { id: 501, question: 'Яка головна вулиця Києва безпосередньо прилягає до Майдану Незалежності?', options: ['Володимирська', 'Хрещатик', 'Подільський узвіз', 'Проспект Науки'], correct: 1 }
    ],
    6: [
      { id: 601, question: 'Хто є архітектором знаменитого Будинку з химерами?', options: ['Владислав Городецький', 'Бартоломео Растреллі', 'Олександр Беретті', 'Лешек Городецький'], correct: 0 }
    ],
    7: [
      { id: 701, question: 'Пам\'ятник якому князю є центральним символом парку Володимирська гірка?', options: ['Володимиру Великому', 'Володимиру Мономаху', 'Ярославу Мудрому', 'Мстиславу Великому'], correct: 0 }
    ],
    8: [
      { id: 801, question: 'У якому історичному та стародавньому районі Києва розташована Контрактова площа?', options: ['Поділ', 'Печерськ', 'Старий Київ', 'Оболонь'], correct: 0 }
    ]
  },
  'Любитель': {
    1: [
      { id: 103, question: 'Яку головну оборонну функцію виконували Золоті Ворота в давнину?', options: ['Головний парадний вхід до міста та фортифікаційна вежа', 'Окреме ізольоване сховище князівських скарбів', 'Тільки спостережний пункт для лучників', 'Митний склад для іноземних товарів'], correct: 0 }
    ],
    2: [
      { id: 202, question: 'На честь якої події (за легендою) князь Ярослав Мудрий збудував Софійський собор?', options: ['Перемога над печенігами', 'Хрещення Русі', 'Укладання миру з Візантією', 'Входження на престол'], correct: 0 }
    ],
    3: [
      { id: 302, question: 'Хто вважається офіційними засновниками Києво-Печерського монастиря у XI столітті?', options: ['Антоній і Феодосій', 'Кирило і Мефодій', 'Нестор і Аліпій', 'Сергій і Герман'], correct: 0 },
      { id: 305, question: 'Чиї мощі, за переказами, покояться в Ближніх печерах Лаври і належать легендарному богатирю-ченцю?', options: ['Іллі Муромця (Чобітка)', 'Нестора Літописця', 'Аліпія Іконописця', 'Марка Печерника'], correct: 0 },
      { id: 306, question: 'Яка історична пам\'ятка писемності була написана ченцем Лаври Нестором у XII столітті?', options: ['Повість минулих літ', 'Слово про похід Ігорів', 'Руська Правда', 'Київський літопис'], correct: 0 }
    ],
    4: [
      { id: 402, question: 'На якому історичному пагорбі Києва розташована Андріївська церква?', options: ['Володимирська гірка', 'Андріївська гора (Уздихальниця)', 'Замкова гора', 'Щекавиця'], correct: 1 },
      { id: 405, question: 'На чиє пряме замовлення була закладена Андріївська церква під час візиту до Києва у 1744 році?', options: ['Імператриці Єлизавети Петрівни', 'Катерини II', 'Княгині Ольги', 'Анни Ярославівни'], correct: 0 },
      { id: 406, question: 'Який колір та оздоблення домінують у внутрішньому оформленні розкішного іконостасу Андріївської церкви?', options: ['Пурпуровий (яскраво-червоний) та золото', 'Смарагдовий та срібло', 'Ніжно-блакитний та ліпнина', 'Білий мармур'], correct: 0 }
    ],
    5: [
      { id: 502, question: 'Як називалася площа, де зараз розташований Майдан Незалежності, у XIX столітті через свій початковий ландшафт?', options: ['Хрещатицька площа', 'Козяче болото', 'Думська площа', 'Софійська площа'], correct: 1 }
    ],
    6: [
      { id: 602, question: 'З якого матеріалу виконані всі дивовижні скульптури істот, морських чудовиськ та химер на фасаді будинку?', options: ['З цементу (бетону)', 'З граніту', 'З гіпсу', 'З мармуру'], correct: 0 },
      { id: 604, question: 'Яке першочергове призначення мав Будинок з химерами для самого Владислава Городецького?', options: ['Був зведений як приватний прибутковий будинок з житлом для автора', 'На замовлення міського драматичного театру', 'Як таємна резиденція масонської ложі', 'Для зберігання мисливських трофеїв'], correct: 0 }
    ],
    7: [
      { id: 702, question: 'Який унікальний релігійний елемент тримає в руці бронзовий князь Володимир на пам\'ятнику?', options: ['Величезний хрест', 'Меч у піхвах', 'Щит з гербом', 'Сувій з законами'], correct: 0 },
      { id: 704, question: 'Який вид транспорту з\'єднує Володимирську гірку з Подолом ще з 1905 року?', options: ['Київський фунікулер', 'Трамвай на канатній тязі', 'Ескалаторна галерея', 'Підвісна канатна дорога'], correct: 0 }
    ],
    8: [
      { id: 802, question: 'Яка знаменита старовинна будівля вищого навчального закладу є архітектурним серцем Контрактової площі?', options: ['Києво-Могилянська академія', 'Київський університет ім. Шевченка', 'Інститут шляхетних дівчат', 'Гімназія вищих наук'], correct: 0 },
      { id: 804, question: 'На честь чого площа історично отримала назву "Контрактова"?', options: ['Через проведення великих торгових ярмарків, де укладалися контракти', 'Через штаб-квартиру гільдії будівельних підрядників', 'Тут підписували міжнародні капітуляції', 'Через першу в місті біржу праці'], correct: 0 }
    ]
  },
  'Експерт': {
    1: [
      { id: 104, question: 'Яка церква була розташована безпосередньо над проїзною аркою Золотих Воріт?', options: ['Церква Благовіщення', 'Церква Святої Софії', 'Георгіївська церква', 'Десятинна церква'], correct: 0 }
    ],
    2: [
      { id: 203, question: 'Яка знаменита мозаїка у головному вівтарі Софійського собору відома в народі як "Нерушима Стіна"?', options: ['Богородиця Оранта', 'Христос Пантократор', 'Євхаристія', 'Іоанн Хреститель'], correct: 0 }
    ],
    3: [
      { id: 303, question: 'У якому столітті Києво-Печерська Лавра офіційно отримала статус "Лаври"?', options: ['У XII столітті', 'У XVII столітті', 'У XVIII столітті', 'У XIX столітті'], correct: 1 },
      { id: 307, question: 'Хто з українських гетьманів виділив шалені кошти на перебудову Лаври у стилі бароко та зведення кам\'яних фортечних мурів навколо неї?', options: ['Іван Мазепа', 'Богдан Хмельницький', 'Петро Конашевич-Сагайдачний', 'Іван Виговський'], correct: 0 },
      { id: 308, question: 'Яка орієнтовна висота Великої Лаврської дзвіниці, що робить її однією з найвищих домінант Києва?', options: ['96,5 метрів', '75 метрів', '120 метрів', '50,5 метрів'], correct: 0 }
    ],
    4: [
      { id: 403, question: 'Яка унікальна інженерно-релігійна особливість конструкції Андріївської церкви ззовні?', options: ['У ній взагалі відсутні дзвони, бо за легендою їхній дзвін викликав би підземний потоп', 'Вона не має внутрішнього іконостасу', 'Вона тримається на повністю залізобетонному каркасі', 'Під нею немає фундаменту, вона тримається на дерев\'яних палях'], correct: 0 },
      { id: 407, question: 'Хто безпосередньо керував будівництвом Андріївської церкви на місці в Києві, втілюючи креслення Растреллі?', options: ['Іван Мічурін', 'Іван Григорович-Барський', 'Степан Ковнір', 'Йоган Шедель'], correct: 0 },
      { id: 408, question: 'Замість традиційного фундаменту Андріївська церква піднята на масивну двоповерхову будівлю-платформу. Яку назву вона має в архітектурі?', options: ['Стилобат', 'Апсида', 'Портик', 'Плінт'], correct: 0 }
    ],
    5: [
      { id: 503, question: 'У якому році головна площа Києва офіційно отримала свою сучасну назву "Майдан Незалежності"?', options: ['1991 рік', '1993 рік', '2004 рік', '2014 рік'], correct: 0 }
    ],
    6: [
      { id: 603, question: 'Яка африканська тварина, за задумом Городецького, «зачаїлася» у вигляді масивної голови безпосередньо під кутовою колоною Будинку з химерами?', options: ['Слон', 'Носоріг', 'Крокодил', 'Бегемот'], correct: 0 }
    ],
    7: [
      { id: 703, question: 'Хто першочергово фінансував створення та відливку бронзової статуї князя Володимира у XIX столітті?', options: ['Приватні пожертви киян та фінансування з державного бюджету', 'Особисті кошти імператора Микола I', 'Києво-Печерська Лавра повністю покрила витрати', 'Гроші меценатів Терещенків'], correct: 0 }
    ],
    8: [
      { id: 803, question: 'Який архітектурний об\'єкт, зведений архітектором Луїджі Руска, було повністю зруйновано у 1930-х роках і відновлено на Контрактовій площі лише у 1998 році?', options: ['Гостинний двір', 'Контрактовий будинок', 'Дзвіниця церкви Богородиці Пирогощої', 'Фонтан Самсон'], correct: 0 }
    ]
  }
}

const loadUsersDatabase = (): UserProfile[] => {
  try {
    const data = localStorage.getItem('metatour_users_db')
    return data ? JSON.parse(data) : []
  } catch (e) {
    return []
  }
}

const loadSavedCooldowns = (): Record<number, number> => {
  try {
    const data = localStorage.getItem('metatour_cooldowns')
    return data ? JSON.parse(data) : {}
  } catch (e) {
    return {}
  }
}

export default createStore<State>({
  state() {
    const activeUsername = localStorage.getItem('metatour_active_user')
    const db = loadUsersDatabase()
    const currentUser = db.find(u => u.username === activeUsername)
    const savedCooldowns = loadSavedCooldowns()

    const now = Date.now()
    const validCooldowns: Record<number, number> = {}
    let activeCompletedIds: number[] = currentUser?.completedLocations ? [...currentUser.completedLocations] : []

    Object.keys(savedCooldowns).forEach(key => {
      const locId = Number(key)
      const endTime = savedCooldowns[locId]
      if (endTime !== undefined && endTime > now) {
        validCooldowns[locId] = endTime
      } else {
        activeCompletedIds = activeCompletedIds.filter(id => id !== locId)
      }
    })

    if (currentUser && activeUsername) {
      const uIdx = db.findIndex(u => u.username === activeUsername)
      if (uIdx !== -1) {
        const userInDb = db[uIdx]
        if (userInDb) {
          userInDb.completedLocations = activeCompletedIds
          localStorage.setItem('metatour_users_db', JSON.stringify(db))
        }
      }
    }

    return {
      username: activeUsername,
      userGender: currentUser?.userGender || null,
      userSkillLevel: currentUser?.userSkillLevel || 'Новачок',
      totalScore: currentUser?.totalScore || 0,
      completedLocations: activeCompletedIds,
      usersDatabase: db,
      cooldowns: validCooldowns,
      currentActiveQuests: {},
      locations: [
        { id: 1, name: 'Золоті Ворота (Київ)', coordinates: [50.4488, 30.5133] },
        { id: 2, name: 'Софійський Собор (Київ)', coordinates: [50.4530, 30.5151] },
        { id: 3, name: 'Києво-Печерська Лавра', coordinates: [50.4346, 30.5574] },
        { id: 4, name: 'Андріївська церква', coordinates: [50.4592, 30.5178] },
        { id: 5, name: 'Майдан Незалежності', coordinates: [50.4507, 30.5230] },
        { id: 6, name: 'Будинок з химерами', coordinates: [50.4450, 30.5285] },
        { id: 7, name: 'Володимирська гірка', coordinates: [50.4561, 30.5273] },
        { id: 8, name: 'Контрактова площа', coordinates: [50.4644, 30.5175] }
      ],
      toastMessage: null,
      toastType: 'success'
    }
  },
  mutations: {
    SET_ACTIVE_USER(state, user: UserProfile) {
      state.username = user.username
      state.userGender = user.userGender
      state.userSkillLevel = user.userSkillLevel
      state.totalScore = user.totalScore
      state.completedLocations = user.completedLocations
    },
    SET_SCORE(state, newScore: number) { state.totalScore = newScore },
    SET_SKILL_LEVEL(state, level: string) { state.userSkillLevel = level },
    ADD_COMPLETED_LOCATION(state, locationId: number) {
      if (!state.completedLocations.includes(locationId)) state.completedLocations.push(locationId)
    },
    REMOVE_COMPLETED_LOCATION(state, locationId: number) {
      state.completedLocations = state.completedLocations.filter(id => id !== locationId)
    },
    SET_COOLDOWN(state, payload: { locationId: number; endTime: number }) {
      state.cooldowns[payload.locationId] = payload.endTime
      localStorage.setItem('metatour_cooldowns', JSON.stringify(state.cooldowns))
    },
    REMOVE_COOLDOWN(state, locationId: number) {
      delete state.cooldowns[locationId]
      localStorage.setItem('metatour_cooldowns', JSON.stringify(state.cooldowns))
    },
    UPDATE_USERS_DATABASE(state, db: UserProfile[]) { state.usersDatabase = db },
    SET_QUEST_FOR_LOCATION(state, payload: { locationId: number; quest: Quest }) {
      state.currentActiveQuests[payload.locationId] = payload.quest
    },
    RECORD_ATTEMPT(state, payload: { username: string; isCorrect: boolean }) {
      const user = state.usersDatabase.find(u => u.username === payload.username)
      if (user) {
        user.totalAttempts = (user.totalAttempts || 0) + 1
        if (payload.isCorrect) user.correctAnswers = (user.correctAnswers || 0) + 1
        localStorage.setItem('metatour_users_db', JSON.stringify(state.usersDatabase))
      }
    },
    CLEAR_SESSION(state) {
      state.username = null
      state.userGender = null
      state.totalScore = 0
      state.userSkillLevel = 'Новачок'
      state.completedLocations = []
      state.cooldowns = {}
      state.currentActiveQuests = {}
      localStorage.removeItem('metatour_cooldowns')
    },
    SHOW_TOAST(state, payload: { message: string; type: 'success' | 'error' }) {
      state.toastMessage = payload.message
      state.toastType = payload.type
    },
    HIDE_TOAST(state) { state.toastMessage = null }
  },
  actions: {
    triggerToast({ commit }, payload: { message: string; type: 'success' | 'error' }) {
      commit('SHOW_TOAST', payload)
      setTimeout(() => { commit('HIDE_TOAST') }, 4000)
    },

    authenticateUser({ commit, dispatch }, payload: { username: string; passwordHash: string; userGender: string }) {
      const db = loadUsersDatabase()
      let user = db.find(u => u.username?.toLowerCase() === payload.username.toLowerCase())
      const secureHash = SHA256(payload.passwordHash).toString()

      if (!user) {
        user = {
          username: payload.username,
          passwordHash: secureHash,
          userGender: payload.userGender,
          userSkillLevel: 'Новачок',
          totalScore: 0,
          completedLocations: [],
          correctAnswers: 0,
          totalAttempts: 0
        }
        db.push(user)
      } else if (user.passwordHash !== secureHash) {
        dispatch('triggerToast', { message: 'Неправильний пароль!', type: 'error' })
        return { success: false, message: 'Неправильний пароль!' }
      }

      localStorage.setItem('metatour_users_db', JSON.stringify(db))
      localStorage.setItem('metatour_active_user', user.username)
      commit('SET_ACTIVE_USER', user)
      commit('UPDATE_USERS_DATABASE', db)
      dispatch('triggerToast', { message: 'Успішний вхід!', type: 'success' })
      dispatch('initCooldownTimers')
      return { success: true, message: 'Успішний вхід!' }
    },

    getOrGenerateQuest({ commit, state }, locationId: number) {
      if (state.currentActiveQuests[locationId]) return state.currentActiveQuests[locationId]

      const location = state.locations.find(l => l.id === locationId)
      if (!location) return null

      const levelBank = LOCAL_QUESTS_BANK[state.userSkillLevel] || LOCAL_QUESTS_BANK['Новачок']
      const questsForLocation = levelBank?.[locationId] || LOCAL_QUESTS_BANK['Новачок']?.[1]

      if (questsForLocation && questsForLocation.length > 0) {
        const randomIndex = Math.floor(Math.random() * questsForLocation.length)
        const selectedQuest = questsForLocation[randomIndex]
        
        if (selectedQuest) {
          commit('SET_QUEST_FOR_LOCATION', { locationId, quest: selectedQuest })
          return selectedQuest
        }
      }

      const fallbackQuest: Quest = {
        id: Date.now(),
        question: `Яке історичне значення має локація ${location.name}?`,
        options: [
          'Об\'єкт культурної спадщини та пам\'ятка історії', 
          'Сучасна реконструйована споруда', 
          'Торговельно-розважальний майданчик'
        ],
        correct: 0
      }
      commit('SET_QUEST_FOR_LOCATION', { locationId, quest: fallbackQuest })
      return fallbackQuest
    },

    async checkAnswer({ commit, state, dispatch }, payload: { locationId: number; selectedOptionIdx: number }) {
      if (state.completedLocations.includes(payload.locationId)) {
        dispatch('triggerToast', { message: 'Ця пам\'ятка зараз перезавантажується!', type: 'error' })
        return { success: false, message: 'Квест відновлюється.' }
      }

      const location = state.locations?.find((loc: Location) => loc.id === payload.locationId)
      if (!location) return { success: false, message: 'Локацію не знайдено!' }

      const currentQuest = state.currentActiveQuests[payload.locationId]
      if (!currentQuest) return { success: false, message: 'Квест не ініціалізовано' }

      const isCorrect = payload.selectedOptionIdx === currentQuest.correct
      
      if (state.username) {
        commit('RECORD_ATTEMPT', { username: state.username, isCorrect })
      }

      if (isCorrect) {
        const newScore = (state.totalScore || 0) + 10
        commit('SET_SCORE', newScore)
        commit('ADD_COMPLETED_LOCATION', payload.locationId)
        
        const cooldownMs = 120000
        const endTime = Date.now() + cooldownMs
        commit('SET_COOLDOWN', { locationId: payload.locationId, endTime })

        let nextLevel = state.userSkillLevel
        if (newScore >= 60) nextLevel = 'Експерт'
        else if (newScore >= 30) nextLevel = 'Любитель'
        if (nextLevel !== state.userSkillLevel) commit('SET_SKILL_LEVEL', nextLevel)

        if (state.username) {
          const db = [...state.usersDatabase]
          const userIdx = db.findIndex((u: UserProfile) => u.username === state.username)
          if (userIdx !== -1) {
            const activeUserInDb = db[userIdx]
            if (activeUserInDb) {
              activeUserInDb.totalScore = newScore
              activeUserInDb.userSkillLevel = nextLevel
              activeUserInDb.completedLocations = [...state.completedLocations]
              localStorage.setItem('metatour_users_db', JSON.stringify(db))
              commit('UPDATE_USERS_DATABASE', db)
            }
          }
        }

        dispatch('triggerToast', { 
          message: `Правильно! +10 XP. Локація "${location.name}" перейшла на перезавантаження.`, 
          type: 'success' 
        })

        setTimeout(() => {
          dispatch('removeLocationFromCooldown', payload.locationId)
        }, cooldownMs)

        return { success: true, message: 'Правильно!' }
      } else {
        dispatch('triggerToast', { message: 'Неправильно. Спробуйте ще раз!', type: 'error' })
        return { success: false, message: 'Неправильно.' }
      }
    },

    removeLocationFromCooldown({ commit, state }, locationId: number) {
      commit('REMOVE_COMPLETED_LOCATION', locationId)
      commit('REMOVE_COOLDOWN', locationId)
      delete state.currentActiveQuests[locationId]

      if (state.username) {
        const db = loadUsersDatabase()
        const uIdx = db.findIndex(u => u.username === state.username)
        if (uIdx !== -1) {
          const userInDb = db[uIdx]
          if (userInDb) {
            userInDb.completedLocations = state.completedLocations
            localStorage.setItem('metatour_users_db', JSON.stringify(db))
            commit('UPDATE_USERS_DATABASE', db)
          }
        }
      }
    },

    initCooldownTimers({ state, dispatch }) {
      const now = Date.now()
      Object.keys(state.cooldowns).forEach(key => {
        const locId = Number(key)
        const endTime = state.cooldowns[locId]
        if (endTime !== undefined) {
          const remainingTime = endTime - now
          if (remainingTime > 0) {
            setTimeout(() => {
              dispatch('removeLocationFromCooldown', locId)
            }, remainingTime)
          } else {
            dispatch('removeLocationFromCooldown', locId)
          }
        } else {
          dispatch('removeLocationFromCooldown', locId)
        }
      })
    },

    logoutUser({ commit }) {
      localStorage.removeItem('metatour_active_user')
      commit('CLEAR_SESSION')
    }
  }
})