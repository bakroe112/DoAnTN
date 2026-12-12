"use client"

import { useState } from "react"
import { TabNavigation } from "@/src/components/ui/tab-navigation"
import {
  CarePreview,
  chapterIcons,
  chapterLabels,
  type Chapter,
} from "./CarePreview"
import styles from "./home.module.css"

const chapters = Object.keys(chapterLabels) as Chapter[]
const chapterDescriptions = {
  schedule:
    "Xem các việc trong ngày và biết việc nào đã hoàn thành, việc nào sắp đến giờ.",
  medication: "Xem giờ uống theo lịch và biết lần uống nào đã được ghi nhận.",
  group: "Xem ai đang cùng chăm sóc và trao đổi với các thành viên trong nhóm.",
}

export function HomeTour() {
  const [chapter, setChapter] = useState<Chapter>("schedule")
  return (
    <section
      id="xem-truoc"
      aria-labelledby="tour-title"
      className={styles.tour}
    >
      <div className={`${styles.wrap} ${styles.tourLayout}`}>
        <div className={styles.tourIntro}>
          <h2 id="tour-title" className={styles.sectionTitle}>
            Xem một ngày chăm sóc
          </h2>
          <p className={styles.tourLead}>
            Chọn một tính năng để xem cách gia đình dùng Hestia.
          </p>
        </div>
        <div className={styles.tourDemo}>
          <TabNavigation
            items={chapterLabels}
            icons={chapterIcons}
            value={chapter}
            onValueChange={setChapter}
            label="Xem trước tính năng Hestia"
            idPrefix="home-tour"
            className={styles.tabs}
            tabClassName={styles.tab}
          />
          <div className={styles.tourPanels}>
            {chapters.map((item) => (
              <div
                key={item}
                className={styles.tourPanel}
                role="tabpanel"
                id={`home-tour-panel-${item}`}
                aria-labelledby={`home-tour-tab-${item}`}
                tabIndex={item === chapter ? 0 : undefined}
                inert={item !== chapter}
              >
                <p className={styles.chapterDescription}>
                  {chapterDescriptions[item]}
                </p>
                <CarePreview chapter={item} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
