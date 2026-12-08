"use client";

import { useEffect, useMemo, useState } from "react";

type Student = {
  id: number;
  name: string;
  course: string;
  marks: number;
  photo: string;
  year: number;
};

export default function ResultPage() {
  const [resultCount, setResultCount] = useState(0);
  const [selectedYear, setSelectedYear] = useState("All");

  const students: Student[] = [
    // 2016
    {
      id: 1,
      name: "Reena Gaidhane",
      course: "MS-CIT",
      marks: 100,
      photo: "/students/2016/reena.jpg",
      year: 2016,
    },
    {
      id: 2,
      name: "Himani Parate",
      course: "MS-CIT",
      marks: 100,
      photo: "/students/2016/himani.jpg",
      year: 2016,
    },
    {
      id: 3,
      name: "Shiwanshi Ranpariya",
      course: "MS-CIT",
      marks: 100,
      photo: "/students/2016/shiwanshi.jpg",
      year: 2016,
    },
    {
      id: 4,
      name: "Rani Karwade",
      course: "MS-CIT",
      marks: 100,
      photo: "/students/2016/rani.jpg",
      year: 2016,
    },
    {
      id: 5,
      name: "Hansraj Rokade",
      course: "MS-CIT",
      marks: 100,
      photo: "/students/2016/hansraj.jpg",
      year: 2016,
    },

    // 2017
    {
      id: 6,
      name: "Snehal Waghade",
      course: "MS-CIT",
      marks: 100,
      photo: "/students/2017/snehal.jpg",
      year: 2017,
    },

    // 2023
    {
      id: 7,
      name: "Prachi Y. Khedkar",
      course: "MS-CIT",
      marks: 100,
      photo: "/students/2023/prachi.jpg",
      year: 2023,
    },

    // 2024
    {
      id: 8,
      name: "Kalyani S. Sawarkar",
      course: "MS-CIT",
      marks: 100,
      photo: "/students/2024/kalyani.jpg",
      year: 2024,
    },
    {
      id: 9,
      name: "Tina L. Gotephode",
      course: "MS-CIT",
      marks: 100,
      photo: "/students/2024/tina.jpg",
      year: 2024,
    },
    {
      id: 10,
      name: "Tinkal L. Gotefode",
      course: "MS-CIT",
      marks: 100,
      photo: "/students/2024/tinkal.jpg",
      year: 2024,
    },
    {
      id: 11,
      name: "Tanmay A. Meshram",
      course: "MS-CIT",
      marks: 100,
      photo: "/students/2024/tanmay.jpg",
      year: 2024,
    },

    // 2025
    {
      id: 12,
      name: "Vinit Borkar",
      course: "MS-CIT",
      marks: 100,
      photo: "/students/2025/vinit.jpg",
      year: 2025,
    },

    // 2026
    {
      id: 13,
      name: "Yugal Dilipkumar Bhure",
      course: "MS-CIT",
      marks: 100,
      photo: "/students/2026/yugal.jpg",
      year: 2026,
    },
    {
      id: 14,
      name: "Greshi Raghunath Bahekar",
      course: "MS-CIT",
      marks: 100,
      photo: "/students/2026/greshi.jpg",
      year: 2026,
    },
    {
      id: 15,
      name: "Kashish Manohar Dhakate",
      course: "MS-CIT",
      marks: 100,
      photo: "/students/2026/kashish.jpg",
      year: 2026,
    },
    {
      id: 16,
      name: "Naina Sunil Nandardhane",
      course: "MS-CIT",
      marks: 100,
      photo: "/students/2026/naina.jpg",
      year: 2026,
    },
    {
      id: 17,
      name: "Simran Devendra Tirpude",
      course: "MS-CIT",
      marks: 100,
      photo: "/students/2026/simran.jpg",
      year: 2026,
    },
  ];

  /* RESULT COUNTER */
  useEffect(() => {
    let current = 0;

    const timer = setInterval(() => {
      current += 2;

      if (current >= 100) {
        current = 100;
        clearInterval(timer);
      }

      setResultCount(current);
    }, 15);

    return () => clearInterval(timer);
  }, []);

  /* YEARS */
  const years = useMemo(() => {
    return Array.from(
      new Set(students.map((student) => student.year))
    ).sort((a, b) => b - a);
  }, []);

  /* FILTER */
  const filteredStudents =
    selectedYear === "All"
      ? students
      : students.filter(
          (student) => student.year === Number(selectedYear)
        );

  /* GROUP BY YEAR */
  const groupedStudents = filteredStudents.reduce(
    (groups: Record<number, Student[]>, student) => {
      if (!groups[student.year]) {
        groups[student.year] = [];
      }

      groups[student.year].push(student);

      return groups;
    },
    {}
  );

  return (
    <main className="page">

      {/* ================= HERO ================= */}

      <section className="hero">

        <div className="heroContent">

          <div className="heroBadge">
            🏆 SUNRISE COMPUTER EDUCATION
          </div>

          <h1>
            Our <span>100/100</span>
            <br />
            Topper Students
          </h1>

          <p>
            Celebrating excellence, dedication and success
            <br />
            of our MS-CIT achievers.
          </p>

          <div className="heroButtons">

            <a href="#topper" className="primaryBtn">
              View Toppers ↓
            </a>

            <a href="/contact" className="secondaryBtn">
              Contact Us
            </a>

          </div>

        </div>

        <div className="heroTrophy">

          <div className="trophyCircle">
            🏆
          </div>

          <div className="floatingBadge badgeOne">
            ⭐ 100/100
          </div>

          <div className="floatingBadge badgeTwo">
            🎓 MS-CIT
          </div>

        </div>

      </section>


      {/* ================= STATS ================= */}

      <section className="stats">

        <div className="statCard">
          <div className="statIcon">🎯</div>
          <div>
            <h2>{resultCount}%</h2>
            <p>Result</p>
          </div>
        </div>

        <div className="statCard">
          <div className="statIcon">🏆</div>
          <div>
            <h2>{students.length}</h2>
            <p>100/100 Toppers</p>
          </div>
        </div>

        <div className="statCard">
          <div className="statIcon">📅</div>
          <div>
            <h2>20+</h2>
            <p>Years Experience</p>
          </div>
        </div>

        <div className="statCard">
          <div className="statIcon">💻</div>
          <div>
            <h2>MS-CIT</h2>
            <p>Course</p>
          </div>
        </div>

      </section>


      {/* ================= RESULTS ================= */}

      <section id="topper" className="resultSection">

        <div className="sectionHeading">

          <span>OUR ACHIEVERS</span>

          <h2>
            100/100 <strong>Topper Students</strong>
          </h2>

          <p>
            Our students who achieved a perfect score in MS-CIT.
          </p>

        </div>


        {/* YEAR FILTER */}

        <div className="yearFilter">

          <button
            className={selectedYear === "All" ? "active" : ""}
            onClick={() => setSelectedYear("All")}
          >
            All
          </button>

          {years.map((year) => (
            <button
              key={year}
              className={
                selectedYear === String(year)
                  ? "active"
                  : ""
              }
              onClick={() => setSelectedYear(String(year))}
            >
              {year}
            </button>
          ))}

        </div>


        {/* YEAR GROUPS */}

        <div className="yearGroups">

          {Object.entries(groupedStudents)
            .sort(
              ([yearA], [yearB]) =>
                Number(yearB) - Number(yearA)
            )
            .map(([year, yearStudents]) => (

              <section
                key={year}
                className={`yearSection ${
                  year === "2026"
                    ? "currentYear"
                    : ""
                }`}
              >

                {/* YEAR HEADER */}

                <div className="yearHeader">

                  <div className="yearTitle">

                    <div className="yearIcon">
                      🏆
                    </div>

                    <div>

                      <span>
                        MS-CIT ACHIEVERS
                      </span>

                      <h3>
                        {year}

                        {year === "2026" && (
                          <small>
                            Latest
                          </small>
                        )}
                      </h3>

                    </div>

                  </div>

                  <div className="yearCount">
                    {yearStudents.length}
                    <span>
                      {yearStudents.length === 1
                        ? " Topper"
                        : " Toppers"}
                    </span>
                  </div>

                </div>


                {/* STUDENTS */}

                <div className="studentGrid">

                  {yearStudents.map(
                    (student, index) => (

                      <div
                        key={student.id}
                        className="studentCard"
                      >

                        <div className="cardRibbon">
                          #{index + 1}
                        </div>


                        {/* PHOTO */}

                        <div className="photoWrapper">

                          <div className="photoRing">

                            <img
                              src={student.photo}
                              alt={student.name}
                              className="photo"
                            />

                          </div>

                          <div className="perfectBadge">
                            ✓
                          </div>

                        </div>


                        {/* NAME */}

                        <h4>
                          {student.name}
                        </h4>


                        {/* COURSE */}

                        <div className="courseTag">
                          💻 {student.course}
                        </div>


                        {/* MARKS */}

                        <div className="marks">

                          <div>
                            <strong>
                              {student.marks}
                            </strong>

                            <span>
                              /100
                            </span>
                          </div>

                          <small>
                            PERFECT SCORE
                          </small>

                        </div>


                        <div className="cardFooter">
                          ⭐ Outstanding Performance
                        </div>

                      </div>

                    )
                  )}

                </div>

              </section>

            ))}

        </div>

      </section>


      {/* ================= CTA ================= */}

      <section className="cta">

        <div>

          <span>
            START YOUR SUCCESS JOURNEY
          </span>

          <h2>
            Your Name Could Be Here Next! 🌟
          </h2>

          <p>
            Join Sunrise Computer Education and build
            your digital skills with practical training.
          </p>

        </div>

        <a href="/admission">
          Get Admission →
        </a>

      </section>


      <style jsx>{`

        * {
          box-sizing: border-box;
        }

        .page {
          min-height: 100vh;
          background: linear-gradient(
            180deg,
            #f8fbff 0%,
            #ffffff 50%,
            #f8fafc 100%
          );
          color: #111827;
          overflow: hidden;
        }


        /* ================= HERO ================= */

        .hero {
          max-width: 1180px;
          margin: auto;
          min-height: 380px;
          padding: 40px 20px 25px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 25px;
        }

        .heroContent {
          max-width: 620px;
        }

        .heroBadge {
          display: inline-block;
          padding: 7px 13px;
          border-radius: 30px;
          background: #eff6ff;
          color: #1d4ed8;
          font-size: 10px;
          font-weight: 900;
          letter-spacing: 1px;
          margin-bottom: 14px;
        }

        .hero h1 {
          margin: 0;
          font-size: clamp(38px, 5vw, 58px);
          line-height: 1.02;
          font-weight: 950;
          letter-spacing: -2.5px;
          color: #0f172a;
        }

        .hero h1 span {
          background: linear-gradient(
            90deg,
            #2563eb,
            #7c3aed
          );
          -webkit-background-clip: text;
          color: transparent;
        }

        .hero p {
          margin: 15px 0 0;
          font-size: 14px;
          line-height: 1.55;
          color: #64748b;
        }

        .heroButtons {
          display: flex;
          gap: 9px;
          margin-top: 19px;
          flex-wrap: wrap;
        }

        .primaryBtn,
        .secondaryBtn {
          text-decoration: none;
          padding: 10px 17px;
          border-radius: 9px;
          font-size: 12px;
          font-weight: 800;
          transition: 0.2s;
        }

        .primaryBtn {
          background: #2563eb;
          color: white;
          box-shadow: 0 6px 15px rgba(37,99,235,0.2);
        }

        .primaryBtn:hover {
          transform: translateY(-2px);
          background: #1d4ed8;
        }

        .secondaryBtn {
          border: 1px solid #dbeafe;
          background: white;
          color: #1e40af;
        }


        /* ================= HERO TROPHY ================= */

        .heroTrophy {
          width: 300px;
          height: 270px;
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .trophyCircle {
          width: 190px;
          height: 190px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 78px;
          background: radial-gradient(
            circle at 30% 25%,
            #ffffff,
            #fef3c7 50%,
            #fde68a
          );
          box-shadow:
            0 20px 45px rgba(234,179,8,0.15),
            inset 0 0 0 10px rgba(255,255,255,0.7);
        }

        .floatingBadge {
          position: absolute;
          background: white;
          padding: 9px 13px;
          border-radius: 9px;
          font-size: 11px;
          font-weight: 900;
          box-shadow: 0 10px 22px rgba(15,23,42,0.1);
        }

        .badgeOne {
          top: 25px;
          right: 5px;
          color: #16a34a;
        }

        .badgeTwo {
          bottom: 25px;
          left: 5px;
          color: #2563eb;
        }


        /* ================= STATS ================= */

        .stats {
          max-width: 1080px;
          margin: 0 auto 38px;
          padding: 0 18px;
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 11px;
        }

        .statCard {
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 13px 15px;
          display: flex;
          align-items: center;
          gap: 10px;
          box-shadow: 0 5px 18px rgba(15,23,42,0.035);
        }

        .statIcon {
          width: 39px;
          height: 39px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
          background: #eff6ff;
          font-size: 18px;
        }

        .statCard h2 {
          margin: 0;
          font-size: 19px;
          font-weight: 900;
          color: #1e3a8a;
        }

        .statCard p {
          margin: 1px 0 0;
          color: #64748b;
          font-size: 10px;
          font-weight: 600;
        }


        /* ================= RESULT SECTION ================= */

        .resultSection {
          max-width: 1180px;
          margin: auto;
          padding: 0 18px 40px;
        }

        .sectionHeading {
          text-align: center;
          margin-bottom: 20px;
        }

        .sectionHeading span {
          font-size: 9px;
          font-weight: 900;
          letter-spacing: 1.7px;
          color: #2563eb;
        }

        .sectionHeading h2 {
          margin: 5px 0;
          font-size: 29px;
          font-weight: 950;
          color: #0f172a;
        }

        .sectionHeading h2 strong {
          color: #2563eb;
        }

        .sectionHeading p {
          margin: 0;
          font-size: 12px;
          color: #64748b;
        }


        /* ================= FILTER ================= */

        .yearFilter {
          display: flex;
          justify-content: center;
          gap: 6px;
          flex-wrap: wrap;
          margin-bottom: 25px;
        }

        .yearFilter button {
          border: 1px solid #e2e8f0;
          background: white;
          color: #475569;
          padding: 7px 13px;
          border-radius: 30px;
          cursor: pointer;
          font-size: 11px;
          font-weight: 800;
          transition: 0.2s;
        }

        .yearFilter button:hover {
          color: #2563eb;
          border-color: #93c5fd;
        }

        .yearFilter button.active {
          background: #2563eb;
          border-color: #2563eb;
          color: white;
          box-shadow: 0 5px 13px rgba(37,99,235,0.18);
        }


        /* ================= YEAR SECTION ================= */

        .yearSection {
          margin-bottom: 30px;
        }

        .currentYear {
          padding: 16px;
          border-radius: 17px;
          background: linear-gradient(
            135deg,
            #eff6ff,
            #f5f3ff
          );
          border: 1px solid #dbeafe;
        }

        .yearHeader {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 14px;
        }

        .yearTitle {
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .yearIcon {
          width: 39px;
          height: 39px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
          background: white;
          box-shadow: 0 5px 13px rgba(15,23,42,0.06);
          font-size: 17px;
        }

        .yearTitle span {
          font-size: 8px;
          font-weight: 900;
          letter-spacing: 1.2px;
          color: #64748b;
        }

        .yearTitle h3 {
          margin: 1px 0 0;
          font-size: 23px;
          font-weight: 950;
          color: #0f172a;
        }

        .yearTitle small {
          font-size: 8px;
          padding: 3px 6px;
          border-radius: 20px;
          background: #16a34a;
          color: white;
          vertical-align: middle;
        }

        .yearCount {
          font-size: 17px;
          font-weight: 900;
          color: #2563eb;
        }

        .yearCount span {
          font-size: 10px;
          color: #64748b;
          font-weight: 700;
        }


        /* ================= STUDENT GRID ================= */

        .studentGrid {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 12px;
        }

        .studentCard {
          position: relative;
          background: white;
          border: 1px solid #e5e7eb;
          border-radius: 13px;
          padding: 15px 10px 0;
          text-align: center;
          overflow: hidden;
          box-shadow: 0 6px 18px rgba(15,23,42,0.045);
          transition: 0.25s ease;
        }

        .studentCard:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 25px rgba(15,23,42,0.09);
          border-color: #bfdbfe;
        }

        .cardRibbon {
          position: absolute;
          top: 8px;
          left: 8px;
          font-size: 8px;
          font-weight: 900;
          color: #64748b;
          background: #f8fafc;
          padding: 4px 6px;
          border-radius: 20px;
        }


        /* ================= PHOTO ================= */

        .photoWrapper {
          width: 82px;
          height: 95px;
          margin: 2px auto 9px;
          position: relative;
        }

        .photoRing {
          width: 82px;
          height: 95px;
          padding: 3px;
          border-radius: 14px;
          background: linear-gradient(
            135deg,
            #f59e0b,
            #fbbf24,
            #fef3c7
          );
        }

        .photo {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
          border-radius: 11px;
          background: #f1f5f9;
        }

        .perfectBadge {
          position: absolute;
          right: -4px;
          bottom: -4px;
          width: 24px;
          height: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: #16a34a;
          border: 2px solid white;
          color: white;
          font-size: 11px;
          font-weight: 900;
        }


        /* ================= STUDENT INFO ================= */

        .studentCard h4 {
          margin: 0;
          min-height: 35px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          line-height: 1.25;
          font-weight: 850;
          color: #0f172a;
        }

        .courseTag {
          display: inline-block;
          margin-top: 5px;
          padding: 4px 8px;
          border-radius: 20px;
          background: #eff6ff;
          color: #2563eb;
          font-size: 9px;
          font-weight: 800;
        }


        /* ================= MARKS ================= */

        .marks {
          margin: 11px -10px 0;
          padding: 8px;
          background: #f0fdf4;
          border-top: 1px solid #dcfce7;
        }

        .marks div {
          color: #15803d;
          line-height: 1;
        }

        .marks strong {
          font-size: 22px;
          font-weight: 950;
        }

        .marks span {
          font-size: 11px;
          font-weight: 800;
          color: #64748b;
        }

        .marks small {
          display: block;
          margin-top: 3px;
          font-size: 6px;
          font-weight: 900;
          letter-spacing: 1px;
          color: #16a34a;
        }

        .cardFooter {
          padding: 7px;
          margin: 0 -10px;
          background: #fafafa;
          color: #94a3b8;
          font-size: 7px;
          font-weight: 800;
        }


        /* ================= CTA ================= */

        .cta {
          max-width: 1140px;
          margin: 0 auto 35px;
          padding: 24px 30px;
          border-radius: 17px;
          background: linear-gradient(
            120deg,
            #1e3a8a,
            #2563eb,
            #4338ca
          );
          color: white;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 20px;
        }

        .cta span {
          font-size: 8px;
          letter-spacing: 1.5px;
          font-weight: 900;
          opacity: 0.8;
        }

        .cta h2 {
          margin: 4px 0;
          font-size: 20px;
          font-weight: 900;
        }

        .cta p {
          margin: 0;
          font-size: 11px;
          line-height: 1.5;
          opacity: 0.85;
          max-width: 600px;
        }

        .cta a {
          white-space: nowrap;
          text-decoration: none;
          background: white;
          color: #1d4ed8;
          padding: 10px 16px;
          border-radius: 8px;
          font-size: 11px;
          font-weight: 900;
          transition: 0.2s;
        }

        .cta a:hover {
          transform: translateY(-2px);
        }


        /* ================= TABLET ================= */

        @media (max-width: 1000px) {

          .hero {
            min-height: 330px;
          }

          .heroTrophy {
            width: 250px;
            height: 230px;
          }

          .trophyCircle {
            width: 165px;
            height: 165px;
            font-size: 65px;
          }

          .stats {
            grid-template-columns: repeat(2, 1fr);
          }

          .studentGrid {
            grid-template-columns: repeat(4, 1fr);
          }

        }


        /* ================= MOBILE ================= */

        @media (max-width: 700px) {

          .hero {
            min-height: auto;
            padding: 30px 16px 20px;
            flex-direction: column;
            text-align: center;
          }

          .heroButtons {
            justify-content: center;
          }

          .heroTrophy {
            width: 220px;
            height: 190px;
          }

          .trophyCircle {
            width: 145px;
            height: 145px;
            font-size: 57px;
          }

          .badgeOne {
            top: 8px;
            right: 0;
          }

          .badgeTwo {
            bottom: 8px;
            left: 0;
          }

          .stats {
            margin-bottom: 30px;
          }

          .studentGrid {
            grid-template-columns: repeat(2, 1fr);
            gap: 9px;
          }

          .cta {
            margin: 0 12px 25px;
            flex-direction: column;
            text-align: center;
            padding: 22px 16px;
          }

        }


        /* ================= SMALL MOBILE ================= */

        @media (max-width: 450px) {

          .hero h1 {
            font-size: 36px;
          }

          .hero p {
            font-size: 12px;
          }

          .sectionHeading h2 {
            font-size: 24px;
          }

          .sectionHeading p {
            font-size: 10px;
          }

          .stats {
            gap: 7px;
            padding: 0 10px;
          }

          .statCard {
            padding: 10px 8px;
            gap: 7px;
          }

          .statIcon {
            width: 34px;
            height: 34px;
            font-size: 15px;
          }

          .statCard h2 {
            font-size: 16px;
          }

          .statCard p {
            font-size: 8px;
          }

          .resultSection {
            padding: 0 10px 30px;
          }

          .currentYear {
            padding: 11px;
          }

          .yearIcon {
            width: 34px;
            height: 34px;
            font-size: 14px;
          }

          .yearTitle h3 {
            font-size: 20px;
          }

          .yearCount {
            font-size: 14px;
          }

          .yearCount span {
            font-size: 8px;
          }

          .studentCard {
            padding: 12px 7px 0;
          }

          .photoWrapper,
          .photoRing {
            width: 70px;
            height: 82px;
          }

          .studentCard h4 {
            font-size: 10px;
            min-height: 34px;
          }

          .courseTag {
            font-size: 8px;
            padding: 3px 7px;
          }

          .marks {
            margin-left: -7px;
            margin-right: -7px;
            padding: 7px;
          }

          .marks strong {
            font-size: 20px;
          }

          .cardFooter {
            margin-left: -7px;
            margin-right: -7px;
            font-size: 6px;
          }

        }

      `}</style>

    </main>
  );
}