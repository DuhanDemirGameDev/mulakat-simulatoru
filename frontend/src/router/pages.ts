import {
  BriefcaseBusiness, ChartNoAxesColumnIncreasing, CircleCheck, ClipboardCheck,
  FileText, History, House, LogIn, MessagesSquare, Settings, UserRound, UserRoundPlus,
  type LucideIcon,
} from 'lucide-react'

export type Page = {
  path: string
  title: string
  description: string
  icon: LucideIcon
  group?: 'Genel' | 'Hesap'
}

export const appPages: Page[] = [
  { path: '/panel', title: 'Ana Sayfa', description: 'Mülakat çalışmalarınıza ve son etkinliklerinize buradan ulaşabileceksiniz.', icon: House, group: 'Genel' },
  { path: '/mulakat/yeni', title: 'Yeni Mülakat', description: 'Prova yapmak istediğiniz pozisyonu ve mülakat seçeneklerini belirleyebileceksiniz.', icon: BriefcaseBusiness, group: 'Genel' },
  { path: '/ozgecmisler', title: 'Özgeçmişlerim', description: 'Mülakat çalışmalarında kullanacağınız özgeçmişleri yönetebileceksiniz.', icon: FileText, group: 'Genel' },
  { path: '/gecmis', title: 'Mülakat Geçmişi', description: 'Tamamladığınız mülakatları ve önceki çalışmalarınızı inceleyebileceksiniz.', icon: History, group: 'Genel' },
  { path: '/profil', title: 'Profilim', description: 'Profil bilgilerinizi görüntüleyip düzenleyebileceksiniz.', icon: UserRound, group: 'Hesap' },
  { path: '/ayarlar', title: 'Ayarlar', description: 'Uygulama tercihlerinizi belirleyebileceksiniz.', icon: Settings, group: 'Hesap' },
  { path: '/mulakat/hazirlik', title: 'Mülakat Hazırlığı', description: 'Görüşmeden önce ortamınızı ve ekipmanınızı kontrol edebileceksiniz.', icon: ClipboardCheck },
  { path: '/mulakat/:id/rapor', title: 'Mülakat Raporu', description: 'Görüşmenize ilişkin geri bildirimleri ve gelişim önerilerini inceleyebileceksiniz.', icon: ChartNoAxesColumnIncreasing },
]

export const authPages: Page[] = [
  { path: '/giris', title: 'Giriş Yap', description: 'Hesabınıza giriş yaparak mülakat çalışmalarınıza erişebileceksiniz.', icon: LogIn },
  { path: '/kayit', title: 'Kayıt Ol', description: 'Mülakat çalışmalarınıza başlamak için bir hesap oluşturabileceksiniz.', icon: UserRoundPlus },
]

export const focusedPages: Page[] = [
  { path: '/mulakat/oturum/:id', title: 'Mülakat Oturumu', description: 'Mülakat provanız bu alanda gerçekleşecek.', icon: MessagesSquare },
  { path: '/mulakat/:id/tamamlandi', title: 'Mülakat Tamamlandı', description: 'Tamamladığınız provanın sonraki adımlarını burada görebileceksiniz.', icon: CircleCheck },
]
