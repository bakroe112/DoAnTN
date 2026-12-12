import Link from "next/link"
import {
  ArrowDown01Icon,
  ArrowRight01Icon,
  ArrowUp01Icon,
  HeartAddIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { SITE_NAME } from "@/lib/brand"
import { ButtonLink } from "@/src/components/ui/button-link"
import { CarePreview } from "./CarePreview"
import { HomeChatPreview } from "./HomeChatPreview"
import { HomeSectionScroll } from "./HomeSectionScroll"
import { HomeTour } from "./HomeTour"
import styles from "./home.module.css"

function HomeBrand() {
  return (
    <Link
      href="/"
      className={styles.brand}
      aria-label={`${SITE_NAME} - Trang chủ`}
    >
      <HugeiconsIcon
        icon={HeartAddIcon}
        aria-hidden="true"
        className={styles.brandMark}
      />
      {SITE_NAME}
    </Link>
  )
}

function HomeFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`${styles.wrap} ${styles.footerInner}`}>
        <div className={styles.footerIdentity}>
          <HomeBrand />
          <p>
            Không gian để gia đình cùng theo dõi và phối hợp chăm sóc người cao
            tuổi.
          </p>
        </div>
        <nav aria-label="Cuối trang" className={styles.footerNav}>
          <div>
            <p className={styles.footerLabel}>Khám phá</p>
            <ul>
              <li>
                <a href="#xem-truoc">Xem trước Hestia</a>
              </li>
              <li>
                <a href="#bat-dau">Chatbot Unity</a>
              </li>
            </ul>
          </div>
          <div>
            <p className={styles.footerLabel}>Tài khoản</p>
            <ul>
              <li>
                <Link href="/auth/signin">Đăng nhập</Link>
              </li>
              <li>
                <Link href="/auth/signup">Đăng ký</Link>
              </li>
            </ul>
          </div>
        </nav>
      </div>
      <div className={styles.footerBar}>
        <div className={`${styles.wrap} ${styles.footerBarInner}`}>
          <small>
            © {new Date().getFullYear()} {SITE_NAME}
          </small>
          <a href="#trang-chu" className={styles.footerTop}>
            Về đầu trang
            <HugeiconsIcon icon={ArrowUp01Icon} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  )
}

function HomeClosing() {
  return (
    <div id="bat-dau" className={styles.closing}>
      <section
        aria-labelledby="chatbot-title"
        className={`${styles.wrap} ${styles.startInner}`}
      >
        <div>
          <p className={styles.chatKicker}>Trợ lý AI của Hestia</p>
          <h2 id="chatbot-title" className={styles.chatTitle}>
            Hỏi <span>Unity</span> về việc chăm sóc
          </h2>
          <p className={styles.chatLead}>
            Đặt câu hỏi về lịch uống thuốc, hồ sơ sức khỏe và những trao đổi
            trong nhóm chăm sóc bạn đang chọn.
          </p>
          <ButtonLink
            href="/chat"
            prefetch={false}
            size="lg"
            className={styles.button}
          >
            Mở chatbot
            <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden="true" />
          </ButtonLink>
        </div>
        <HomeChatPreview />
      </section>
      <HomeFooter />
    </div>
  )
}

export function HomePage() {
  return (
    <div id="trang-chu" className={styles.home}>
      <HomeSectionScroll />
      <a className={styles.skip} href="#noi-dung">
        Đến nội dung chính
      </a>
      <header className={styles.header}>
        <div className={`${styles.wrap} ${styles.headerInner}`}>
          <HomeBrand />
          <nav aria-label="Trang chủ" className={styles.nav}>
            <a href="#xem-truoc">Tính năng</a>
            <a href="#bat-dau">Chatbot</a>
          </nav>
          <div className={styles.headerActions}>
            <ButtonLink
              href="/auth/signin"
              variant="ghost"
              className={styles.button}
            >
              Đăng nhập
            </ButtonLink>
            <ButtonLink href="/auth/signup" className={styles.button}>
              Đăng ký
            </ButtonLink>
          </div>
        </div>
      </header>

      <main id="noi-dung" tabIndex={-1}>
        <section aria-labelledby="home-title" className={styles.hero}>
          <div className={`${styles.wrap} ${styles.heroLayout}`}>
            <div className={styles.intro}>
              <h1 id="home-title" className={styles.title}>
                Cùng chăm sóc <span>người cao tuổi</span>
              </h1>
              <p className={styles.lead}>
                Lịch sinh hoạt, giờ uống thuốc và việc cần làm của người thân ở
                cùng một nơi để cả gia đình theo dõi.
              </p>
              <div className={styles.heroActions}>
                <ButtonLink
                  href="/auth/signup"
                  size="lg"
                  className={styles.button}
                >
                  Tạo tài khoản{" "}
                  <HugeiconsIcon icon={ArrowRight01Icon} aria-hidden="true" />
                </ButtonLink>
                <ButtonLink
                  href="#xem-truoc"
                  variant="outline"
                  size="lg"
                  className={styles.button}
                >
                  Xem trước Hestia{" "}
                  <HugeiconsIcon icon={ArrowDown01Icon} aria-hidden="true" />
                </ButtonLink>
              </div>
            </div>
            <div className={styles.product}>
              <CarePreview chapter="schedule" compact />
            </div>
          </div>
        </section>

        <HomeTour />
      </main>

      <HomeClosing />
    </div>
  )
}
