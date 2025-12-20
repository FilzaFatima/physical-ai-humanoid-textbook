import React from 'react';
import styles from './styles.module.css';
import Link from '@docusaurus/Link';

const chapters = [
  {
    title: 'Introduction',
    url: '/docs/intro',
  },
  {
    title: 'Chapter 1: ROS2',
    url: '/docs/chapter-1-ros2',
  },
  {
    title: 'Chapter 2: Gazebo',
    url: '/docs/chapter-2-gazebo',
  },
  {
    title: 'Chapter 3: Isaac Sim',
    url: '/docs/chapter-3-isaac',
  },
  {
    title: 'Chapter 4: Vision Language Models',
    url: '/docs/chapter-4-vla',
  },
  {
    title: 'Chapter 5: Humanoid Robotics',
    url: '/docs/chapter-5-humanoid',
  },
  {
    title: 'Chapter 6: Conversational AI',
    url: '/docs/chapter-6-conversational',
  },
  {
    title: 'Capstone Project',
    url: '/docs/capstone',
  },
];

export default function Book() {
  return (
    <div className={styles.bookContainer}>
      <div className={styles.book}>
        <div className={styles.cover}>
          <img src="/img/undraw_docusaurus_mountain.svg" alt="Book Cover" className={styles.coverImage} />
          <h1>Physical AI & Humanoid Robotics</h1>
          <p>An Interactive Textbook</p>
        </div>
        <div className={styles.content}>
          <h2>Table of Contents</h2>
          <ul>
            {chapters.map((chapter, index) => (
              <li key={index}>
                <Link to={chapter.url}>{chapter.title}</Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
