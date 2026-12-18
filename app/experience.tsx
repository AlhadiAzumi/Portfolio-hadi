"use client"
import { useRef } from "react"
import { motion, useScroll, useSpring } from "framer-motion"
import FadeDown from "@/components/animations/FadeDown"

interface ExperienceItem {
  id: number
  company: string
  role: string
  date: string
  description: string
  skills: string[]
}

const experiences: ExperienceItem[] = [
  {
    id: 3,
    company: "KOMIT PNL",
    role: "Chairman",
    date: "Dec 2026 - Present",
    description: "Elected as Chairman of KOMIT PNL (Komunitas Mahasiswa Teknik Informatika dan Teknologi) for the 2026–2027 period. Leading the organization alongside the Vice Chairman and Executive Board (BPH) to set strategic direction, oversee program execution, strengthen cross-division collaboration, and foster a supportive and impactful community for Informatics Engineering students at Lhokseumawe State Polytechnic.",
    skills: ["Leadership", "Organizational Leadership"],
  },
  {
    id: 1,
    company: "KOMIT PNL",
    role: "Digihub Division Member",
    date: "Jul 2026 - Dec 2026",
    description: "As a member of the Digihub Division at KOMIT PNL, I contribute to the design, development, and execution of digital solutions and tech initiatives that support the organization's ecosystem. My role involves collaborating with cross-functional team members to build and maintain digital platforms, optimize workflows, and apply software engineering principles to real-world community projects.",
    skills: ["Software Development", "Web Development", "Design Graphics"],
  },
  {
    id: 2,
    company: "UKM-POLICY PNL",
    role: "Networking Division Member",
    date: "Apr 2026 - Present",
    description: "As a member of the Networking Division at UKM Policy PNL, I focus on learning, implementing, and maintaining network infrastructure, Linux operating systems, and open-source technologies. My responsibilities include technical support, network configuration, and contributing to community projects that enhance digital skills and knowledge in the academic environment.",
    skills: ["Networking", "Linux", "Open Source"],
  }
]

export default function Experience() {
  const containerRef = useRef<HTMLDivElement>(null)

  // Track scroll position of the entire section
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start center", "end center"],
  })

  // Add a slight spring physics to the line growth for smoothness
  const scaleY = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  })

  return (
    <section id="experience" className="w-full max-w-7xl mx-auto py-24 md:py-32 cursor-default bg-background relative border-t border-text-secondary/10" ref={containerRef}>
      <FadeDown>
        <div className="max-w-7xl mx-auto px-6 md:px-12 mb-16 md:mb-24 w-full text-left">
          <h2 className="text-sm font-bold tracking-[0.2em] text-text-secondary uppercase mb-4">Career & Leadership</h2>
          <h3 className="text-4xl md:text-5xl lg:text-6xl font-black text-text-primary tracking-tighter">Experience</h3>
        </div>
      </FadeDown>

      <div className="max-w-7xl mx-auto px-6 md:px-12 relative group/list flex flex-col gap-6">
        {experiences.map((exp, index) => {
          const hasPreviousSameCompany = index > 0 && experiences[index - 1].company === exp.company
          const hasNextSameCompany = index < experiences.length - 1 && exp.company === experiences[index + 1].company
          const isPartOfCompanyTrack = hasPreviousSameCompany || hasNextSameCompany

          return (
            <motion.div key={exp.id} initial={{ opacity: 0, y: 40, filter: "blur(5px)" }} whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }} viewport={{ once: true, margin: "-100px" }} transition={{ duration: 0.8, delay: index * 0.1 }} className="group/item relative grid grid-cols-[24px_minmax(0,1fr)] gap-4 p-6 md:p-8 rounded-2xl transition-all duration-500 hover:!opacity-100 hover:!blur-none group-hover/list:opacity-40 group-hover/list:blur-[2px] hover:bg-text-secondary/5 hover:shadow-lg border border-transparent hover:border-text-secondary/10">
              {hasNextSameCompany && (
                <span aria-hidden="true" className="absolute left-9 md:left-11 top-[34px] md:top-[42px] bottom-[-58px] md:bottom-[-66px] w-px bg-text-secondary/25" />
              )}
              {isPartOfCompanyTrack && (
                <div className="relative z-10 flex justify-center pt-1">
                  <span aria-hidden="true" className="h-3 w-3 rounded-full border-[3px] border-text-secondary/50 bg-background" />
                </div>
              )}

              <div className="col-start-2 grid grid-cols-1 md:grid-cols-4 gap-4 md:gap-8">
                <div className="md:col-span-1 pt-1 md:pt-2">
                  <span className="text-xs font-bold tracking-widest text-text-secondary uppercase">{exp.date}</span>
                </div>

                <div className="md:col-span-3 flex flex-col">
                  <h4 className="text-2xl font-bold text-text-primary tracking-tight mb-1 group-hover/item:text-text-primary transition-colors">{exp.role}</h4>
                  <h5 className="text-sm font-bold text-text-secondary tracking-wide uppercase mb-6">{exp.company}</h5>

                  <p className="text-base text-text-secondary font-medium leading-relaxed mb-6">{exp.description}</p>

                  <div className="flex flex-wrap gap-2">
                    {exp.skills.map((skill, i) => (
                      <span key={i} className="text-xs font-bold bg-background md:bg-thirdary text-text-primary px-3 py-1.5 rounded-lg border border-text-secondary/10 uppercase tracking-wider group-hover/item:bg-background transition-colors duration-300">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>
    </section>
  )
}
