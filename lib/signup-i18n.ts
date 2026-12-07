export type AuthLanguageCode =
  | 'en'
  | 'zh'
  | 'es'
  | 'ja'
  | 'ko'
  | 'fr'
  | 'ar'
  | 'de'
  | 'pt'
  | 'ru'

export interface AuthLanguageOption {
  code: AuthLanguageCode
  label: string
  dir?: 'ltr' | 'rtl'
}

export const AUTH_LANGUAGES: AuthLanguageOption[] = [
  { code: 'en', label: 'English' },
  { code: 'zh', label: '简体中文' },
  { code: 'es', label: 'Español' },
  { code: 'ja', label: '日本語' },
  { code: 'ko', label: '한국어' },
  { code: 'fr', label: 'Français' },
  { code: 'ar', label: 'العربية', dir: 'rtl' },
  { code: 'de', label: 'Deutsch' },
  { code: 'pt', label: 'Português' },
  { code: 'ru', label: 'Русский' },
]

export interface SignupCopy {
  allLanguages: string
  createAccountTitle: string
  createAccountSubtitle: string
  emailPlaceholder: string
  hasAccount: string
  goToLogin: string
  continueBtn: string
  sendingCode: string
  orContinueWith: string
  accountDetailsTitle: string
  accountDetailsSubtitle: string
  nameLabel: string
  namePlaceholder: string
  passwordLabel: string
  passwordPlaceholder: string
  countryLabel: string
  optionalDetails: string
  backToEmail: string
  verifyTitle: string
  verifySubtitle: string
  didNotReceive: string
  resendOtp: string
  changeEmail: string
  welcomeTitle: string
  goToDashboard: string
  openVoiceStudio: string
  termsPrefix: string
  termsLink: string
  andWord: string
  privacyLink: string
}

const EN_COPY: SignupCopy = {
  allLanguages: 'All Languages',
  createAccountTitle: 'Create an account',
  createAccountSubtitle: 'Enter your email below to create your account',
  emailPlaceholder: 'Email Address',
  hasAccount: 'Have an account?',
  goToLogin: 'Go to login',
  continueBtn: 'Continue',
  sendingCode: 'Sending code...',
  orContinueWith: 'or continue with',
  accountDetailsTitle: 'Finish setting up',
  accountDetailsSubtitle: 'Complete your profile to receive free starter credits',
  nameLabel: 'Full name',
  namePlaceholder: 'Your full name',
  passwordLabel: 'Password',
  passwordPlaceholder: 'At least 8 characters',
  countryLabel: 'Country & currency',
  optionalDetails: 'Phone, referral & promo code (optional)',
  backToEmail: 'Back to email',
  verifyTitle: 'Verification Code',
  verifySubtitle: 'Check your email, we will send you a code to complete the verification',
  didNotReceive: "Didn't receive the code?",
  resendOtp: 'Resend OTP',
  changeEmail: 'Use a different email',
  welcomeTitle: 'Welcome to Pictura',
  goToDashboard: 'Go to Dashboard',
  openVoiceStudio: 'Open Voice Studio',
  termsPrefix: 'By continuing, you agree to our',
  termsLink: 'Terms of Service',
  andWord: 'and',
  privacyLink: 'Privacy Policy',
}

export const SIGNUP_TRANSLATIONS: Record<AuthLanguageCode, SignupCopy> = {
  en: EN_COPY,
  zh: {
    ...EN_COPY,
    allLanguages: '所有语言',
    createAccountTitle: '创建账户',
    createAccountSubtitle: '在下方输入您的电子邮箱以创建账户',
    emailPlaceholder: '电子邮箱地址',
    hasAccount: '已有账户？',
    goToLogin: '前往登录',
    continueBtn: '继续',
    sendingCode: '正在发送验证码...',
    orContinueWith: '或使用以下方式继续',
    accountDetailsTitle: '完善账户信息',
    accountDetailsSubtitle: '填写基本信息即可领取免费体验额度',
    nameLabel: '姓名',
    namePlaceholder: '您的姓名',
    passwordLabel: '密码',
    passwordPlaceholder: '至少 8 位字符',
    backToEmail: '返回修改邮箱',
    verifyTitle: '验证码',
    verifySubtitle: '请查看您的邮箱，我们将发送 6 位验证码以完成验证',
    didNotReceive: '没有收到验证码？',
    resendOtp: '重新发送',
    changeEmail: '更换邮箱地址',
    welcomeTitle: '欢迎加入 Pictura',
    goToDashboard: '进入控制台',
    openVoiceStudio: '打开语音工作室',
  },
  es: {
    ...EN_COPY,
    allLanguages: 'Todos los idiomas',
    createAccountTitle: 'Crear una cuenta',
    createAccountSubtitle: 'Ingresa tu correo electrónico para crear tu cuenta',
    emailPlaceholder: 'Correo electrónico',
    hasAccount: '¿Ya tienes una cuenta?',
    goToLogin: 'Ir a iniciar sesión',
    continueBtn: 'Continuar',
    sendingCode: 'Enviando código...',
    orContinueWith: 'o continúa con',
    accountDetailsTitle: 'Completa tu perfil',
    accountDetailsSubtitle: 'Añade tus datos para recibir créditos gratuitos',
    nameLabel: 'Nombre completo',
    namePlaceholder: 'Tu nombre',
    passwordLabel: 'Contraseña',
    passwordPlaceholder: 'Mínimo 8 caracteres',
    backToEmail: 'Volver al correo',
    verifyTitle: 'Código de verificación',
    verifySubtitle: 'Revisa tu correo, te enviaremos un código para completar la verificación',
    didNotReceive: '¿No recibiste el código?',
    resendOtp: 'Reenviar código',
    changeEmail: 'Cambiar correo',
    welcomeTitle: 'Bienvenido a Pictura',
    goToDashboard: 'Ir al panel',
    openVoiceStudio: 'Abrir Voice Studio',
  },
  ja: {
    ...EN_COPY,
    allLanguages: 'すべての言語',
    createAccountTitle: 'アカウントを作成',
    createAccountSubtitle: 'アカウントを作成するにはメールアドレスを入力してください',
    emailPlaceholder: 'メールアドレス',
    hasAccount: 'すでにアカウントをお持ちですか？',
    goToLogin: 'ログインへ',
    continueBtn: '続ける',
    sendingCode: 'コードを送信中...',
    orContinueWith: 'または以下で続ける',
    accountDetailsTitle: 'プロフィール設定',
    accountDetailsSubtitle: '基本情報を入力して無料クレジットを受け取りましょう',
    nameLabel: '氏名',
    namePlaceholder: 'お名前',
    passwordLabel: 'パスワード',
    passwordPlaceholder: '8文字以上',
    backToEmail: 'メールアドレスに戻る',
    verifyTitle: '認証コード',
    verifySubtitle: 'メールをご確認ください。認証用の6桁コードをお送りします',
    didNotReceive: 'コードが届きませんか？',
    resendOtp: 'コードを再送',
    changeEmail: '別のメールアドレスを使う',
    welcomeTitle: 'Picturaへようこそ',
    goToDashboard: 'ダッシュボードへ',
    openVoiceStudio: 'Voice Studioを開く',
  },
  ko: {
    ...EN_COPY,
    allLanguages: '모든 언어',
    createAccountTitle: '계정 만들기',
    createAccountSubtitle: '계정을 만들려면 아래에 이메일을 입력하세요',
    emailPlaceholder: '이메일 주소',
    hasAccount: '이미 계정이 있나요?',
    goToLogin: '로그인으로 이동',
    continueBtn: '계속하기',
    sendingCode: '코드 전송 중...',
    orContinueWith: '또는 다음으로 계속',
    accountDetailsTitle: '프로필 마무리',
    accountDetailsSubtitle: '정보를 입력하고 무료 크레딧을 받으세요',
    nameLabel: '이름',
    namePlaceholder: '성함',
    passwordLabel: '비밀번호',
    passwordPlaceholder: '최소 8자 이상',
    backToEmail: '이메일로 돌아가기',
    verifyTitle: '인증 코드',
    verifySubtitle: '이메일을 확인해 주세요. 인증을 완료할 6자리 코드를 보내드립니다',
    didNotReceive: '코드를 받지 못했나요?',
    resendOtp: '코드 재전송',
    changeEmail: '다른 이메일 사용',
    welcomeTitle: 'Pictura에 오신 것을 환영합니다',
    goToDashboard: '대시보드로 이동',
    openVoiceStudio: 'Voice Studio 열기',
  },
  fr: {
    ...EN_COPY,
    allLanguages: 'Toutes les langues',
    createAccountTitle: 'Créer un compte',
    createAccountSubtitle: 'Saisissez votre e-mail ci-dessous pour créer votre compte',
    emailPlaceholder: 'Adresse e-mail',
    hasAccount: 'Déjà un compte ?',
    goToLogin: 'Se connecter',
    continueBtn: 'Continuer',
    sendingCode: 'Envoi du code...',
    orContinueWith: 'ou continuer avec',
    accountDetailsTitle: 'Finaliser votre compte',
    accountDetailsSubtitle: 'Complétez votre profil pour recevoir vos crédits offerts',
    nameLabel: 'Nom complet',
    namePlaceholder: 'Votre nom',
    passwordLabel: 'Mot de passe',
    passwordPlaceholder: 'Au moins 8 caractères',
    backToEmail: "Retour à l'e-mail",
    verifyTitle: 'Code de vérification',
    verifySubtitle: 'Vérifiez vos e-mails, nous vous envoyons un code pour terminer la vérification',
    didNotReceive: 'Code non reçu ?',
    resendOtp: 'Renvoyer le code',
    changeEmail: "Utiliser un autre e-mail",
    welcomeTitle: 'Bienvenue sur Pictura',
    goToDashboard: 'Aller au tableau de bord',
    openVoiceStudio: 'Ouvrir Voice Studio',
  },
  ar: {
    ...EN_COPY,
    allLanguages: 'جميع اللغات',
    createAccountTitle: 'إنشاء حساب',
    createAccountSubtitle: 'أدخل بريدك الإلكتروني أدناه لإنشاء حسابك',
    emailPlaceholder: 'البريد الإلكتروني',
    hasAccount: 'لديك حساب بالفعل؟',
    goToLogin: 'تسجيل الدخول',
    continueBtn: 'متابعة',
    sendingCode: 'جارٍ إرسال الرمز...',
    orContinueWith: 'أو المتابعة عبر',
    accountDetailsTitle: 'إكمال بيانات الحساب',
    accountDetailsSubtitle: 'أكمل ملفك الشخصي للحصول على رصيد مجاني',
    nameLabel: 'الاسم الكامل',
    namePlaceholder: 'اسمك الكامل',
    passwordLabel: 'كلمة المرور',
    passwordPlaceholder: '8 أحرف على الأقل',
    backToEmail: 'العودة إلى البريد الإلكتروني',
    verifyTitle: 'رمز التحقق',
    verifySubtitle: 'تحقق من بريدك الإلكتروني، سنرسل إليك رمزاً لإكمال التحقق',
    didNotReceive: 'لم تستلم الرمز؟',
    resendOtp: 'إعادة إرسال الرمز',
    changeEmail: 'تغيير البريد الإلكتروني',
    welcomeTitle: 'مرحباً بك في Pictura',
    goToDashboard: 'الانتقال إلى لوحة التحكم',
    openVoiceStudio: 'فتح استوديو الصوت',
  },
  de: {
    ...EN_COPY,
    allLanguages: 'Alle Sprachen',
    createAccountTitle: 'Konto erstellen',
    createAccountSubtitle: 'Geben Sie unten Ihre E-Mail-Adresse ein, um Ihr Konto zu erstellen',
    emailPlaceholder: 'E-Mail-Adresse',
    hasAccount: 'Bereits ein Konto?',
    goToLogin: 'Zur Anmeldung',
    continueBtn: 'Weiter',
    sendingCode: 'Code wird gesendet...',
    orContinueWith: 'oder weiter mit',
    accountDetailsTitle: 'Profil vervollständigen',
    accountDetailsSubtitle: 'Schließen Sie Ihr Profil ab, um Startguthaben zu erhalten',
    nameLabel: 'Vollständiger Name',
    namePlaceholder: 'Ihr Name',
    passwordLabel: 'Passwort',
    passwordPlaceholder: 'Mindestens 8 Zeichen',
    backToEmail: 'Zurück zur E-Mail',
    verifyTitle: 'Bestätigungscode',
    verifySubtitle: 'Prüfen Sie Ihr Postfach — wir senden Ihnen einen Code zur Bestätigung',
    didNotReceive: 'Keinen Code erhalten?',
    resendOtp: 'Code erneut senden',
    changeEmail: 'Andere E-Mail verwenden',
    welcomeTitle: 'Willkommen bei Pictura',
    goToDashboard: 'Zum Dashboard',
    openVoiceStudio: 'Voice Studio öffnen',
  },
  pt: {
    ...EN_COPY,
    allLanguages: 'Todos os idiomas',
    createAccountTitle: 'Criar uma conta',
    createAccountSubtitle: 'Digite seu e-mail abaixo para criar sua conta',
    emailPlaceholder: 'Endereço de e-mail',
    hasAccount: 'Já tem uma conta?',
    goToLogin: 'Ir para login',
    continueBtn: 'Continuar',
    sendingCode: 'Enviando código...',
    orContinueWith: 'ou continuar com',
    accountDetailsTitle: 'Concluir cadastro',
    accountDetailsSubtitle: 'Complete seu perfil para receber créditos gratuitos',
    nameLabel: 'Nome completo',
    namePlaceholder: 'Seu nome',
    passwordLabel: 'Senha',
    passwordPlaceholder: 'Pelo menos 8 caracteres',
    backToEmail: 'Voltar ao e-mail',
    verifyTitle: 'Código de verificação',
    verifySubtitle: 'Verifique seu e-mail, enviaremos um código para concluir a verificação',
    didNotReceive: 'Não recebeu o código?',
    resendOtp: 'Reenviar código',
    changeEmail: 'Usar outro e-mail',
    welcomeTitle: 'Bem-vindo ao Pictura',
    goToDashboard: 'Ir para o painel',
    openVoiceStudio: 'Abrir Voice Studio',
  },
  ru: {
    ...EN_COPY,
    allLanguages: 'Все языки',
    createAccountTitle: 'Создать аккаунт',
    createAccountSubtitle: 'Введите ваш email ниже, чтобы создать аккаунт',
    emailPlaceholder: 'Электронная почта',
    hasAccount: 'Уже есть аккаунт?',
    goToLogin: 'Войти',
    continueBtn: 'Продолжить',
    sendingCode: 'Отправка кода...',
    orContinueWith: 'или продолжить через',
    accountDetailsTitle: 'Завершите настройку',
    accountDetailsSubtitle: 'Заполните профиль, чтобы получить стартовые кредиты',
    nameLabel: 'Полное имя',
    namePlaceholder: 'Ваше имя',
    passwordLabel: 'Пароль',
    passwordPlaceholder: 'Минимум 8 символов',
    backToEmail: 'Назад к email',
    verifyTitle: 'Код подтверждения',
    verifySubtitle: 'Проверьте почту — мы отправим 6-значный код для подтверждения',
    didNotReceive: 'Не получили код?',
    resendOtp: 'Отправить повторно',
    changeEmail: 'Изменить email',
    welcomeTitle: 'Добро пожаловать в Pictura',
    goToDashboard: 'Перейти в панель',
    openVoiceStudio: 'Открыть Voice Studio',
  },
}
