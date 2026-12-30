import type { LessonVideo } from "@semms/api";

/**
 * Editorially selected YouTube embeds, matched only to lessons where the linked
 * video covers the lesson's subject. Run scripts/check-lesson-videos.mjs on a
 * computer that can open YouTube to confirm that each one still plays.
 * These are reference links, never copied or downloaded video assets.
 * Avoid automatically guessing a video for an unmatched lesson.
 */
const SOURCES: Record<string, { youtube_id: string; title: string; start_seconds?: number; end_seconds?: number }[]> = {
  "The cell and cell theory": [
    { youtube_id: "8IlzKri08kk", title: "Introduction to Cells: The Grand Cell Tour | Amoeba Sisters", start_seconds: 70, end_seconds: 195 },
  ],
  "Prokaryotic and eukaryotic cells": [
    { youtube_id: "8IlzKri08kk", title: "Prokaryotes and eukaryotes | Amoeba Sisters", start_seconds: 115, end_seconds: 195 },
  ],
  "Plant cells, animal cells, and a short review": [
    { youtube_id: "8IlzKri08kk", title: "Comparing plant and animal cells | Amoeba Sisters", start_seconds: 430, end_seconds: 500 },
  ],
  "Osmosis": [
    { youtube_id: "L-osEc07vMs", title: "Osmosis and Water Potential (Updated) | Amoeba Sisters", start_seconds: 59 },
  ],
  "Cell division and mitosis": [
    { youtube_id: "ShEzlXZPpPM", title: "Mitosis (UPDATED 2026) | Amoeba Sisters" },
  ],
  "Meiosis I and meiosis II": [
    { youtube_id: "VzDMG7ke69g", title: "Meiosis (Updated) | Amoeba Sisters", start_seconds: 216 },
  ],
  "Why cell division matters": [
    { youtube_id: "ShEzlXZPpPM", title: "Mitosis for growth and repair | Amoeba Sisters", start_seconds: 32, end_seconds: 85 },
  ],
  "What heredity is and why it matters": [
    { youtube_id: "8m6hHRlKwxY", title: "DNA, Chromosomes, Genes, and Traits: An Intro to Heredity | Amoeba Sisters" },
  ],
  "Genes, DNA, and how genes work": [
    { youtube_id: "8m6hHRlKwxY", title: "Genes, DNA, and heredity | Amoeba Sisters", start_seconds: 205 },
  ],
  "Chromosomes and their relationship to genes": [
    { youtube_id: "8m6hHRlKwxY", title: "Chromosomes and genes | Amoeba Sisters", start_seconds: 330 },
  ],
  "Arithmetic and weighted means": [
    { youtube_id: "XZo4xyJXCak", title: "Introduction to Statistics | The Organic Chemistry Tutor" },
  ],
  "Ungrouped median and mode": [
    { youtube_id: "XZo4xyJXCak", title: "Introduction to Statistics | The Organic Chemistry Tutor" },
  ],
  "Construct and interpret a box plot": [
    { youtube_id: "XZo4xyJXCak", title: "Introduction to Statistics | The Organic Chemistry Tutor" },
  ],
  "Select and draw graphs": [
    { youtube_id: "XZo4xyJXCak", title: "Introduction to Statistics | The Organic Chemistry Tutor" },
  ],
  "Build and verify frequency distributions": [
    { youtube_id: "XZo4xyJXCak", title: "Introduction to Statistics | The Organic Chemistry Tutor" },
  ],
  // Added 25 December 2026: title, channel and subject checked on each video's own page.
  "Model events over an interval": [
    { youtube_id: "jmqZG6roVqU", title: "An Introduction to the Poisson Distribution | jbstatistics" },
  ],
  "Count trials through the first success": [
    { youtube_id: "zq9Oz82iHf0", title: "An Introduction to the Geometric Distribution | jbstatistics" },
  ],
  "Moments, tails and lack of memory": [
    { youtube_id: "zq9Oz82iHf0", title: "An Introduction to the Geometric Distribution | jbstatistics" },
  ],
  "Select from a finite population": [
    { youtube_id: "L2KMttDm3aY", title: "An Introduction to the Hypergeometric Distribution | jbstatistics" },
  ],
  "Derive and use binomial results": [
    { youtube_id: "8fqkQRjcR1M", title: "The Binomial Distribution: Mathematically Deriving the Mean and Variance | jbstatistics" },
  ],
  "Gamma function and normalisation": [
    { youtube_id: "J0Yzmb_PY3Y", title: "39 - The gamma distribution - an introduction | Ox educ" },
  ],
  "Moments and a labelled connection": [
    { youtube_id: "J0Yzmb_PY3Y", title: "39 - The gamma distribution - an introduction | Ox educ" },
  ],
  "Implement simple random sampling": [
    { youtube_id: "be9e-Q-jC-0", title: "Sampling: Simple Random, Convenience, systematic, cluster, stratified - Statistics Help | Dr Nic's Maths and Stats" },
  ],
  "Stratify for subgroup representation": [
    { youtube_id: "be9e-Q-jC-0", title: "Sampling: Simple Random, Convenience, systematic, cluster, stratified - Statistics Help | Dr Nic's Maths and Stats" },
  ],
  "Sample clusters": [
    { youtube_id: "be9e-Q-jC-0", title: "Sampling: Simple Random, Convenience, systematic, cluster, stratified - Statistics Help | Dr Nic's Maths and Stats" },
  ],
  "Use a random start and fixed interval": [
    { youtube_id: "be9e-Q-jC-0", title: "Sampling: Simple Random, Convenience, systematic, cluster, stratified - Statistics Help | Dr Nic's Maths and Stats" },
  ],
  "Plan sample size for a proportion": [
    { youtube_id: "mmgZI2G6ibI", title: "Confidence Intervals for a Proportion: Determining the Minimum Sample Size | jbstatistics" },
  ],
  "Work with category counts": [
    { youtube_id: "gkgyg-eR0TQ", title: "Chi-square Tests for One-way Tables | jbstatistics" },
  ],
  "Compare several population means": [
    { youtube_id: "ZQEmSzrmBJc", title: "How to Calculate a One-Way ANOVA by Hand | Daniel Storage" },
  ],
  "Compute the ANOVA table": [
    { youtube_id: "ZQEmSzrmBJc", title: "How to Calculate a One-Way ANOVA by Hand | Daniel Storage" },
  ],
  "Permutations and repeated symbols": [
    { youtube_id: "XJnIdRXUi7A", title: "Permutations and Combinations Tutorial | The Organic Chemistry Tutor" },
  ],
  "Combinations and restrictions": [
    { youtube_id: "XJnIdRXUi7A", title: "Permutations and Combinations Tutorial | The Organic Chemistry Tutor" },
  ],
  "Permutations combinations and repeated letters": [
    { youtube_id: "XJnIdRXUi7A", title: "Permutations and Combinations Tutorial | The Organic Chemistry Tutor" },
  ],
  "Replacement and total probability": [
    { youtube_id: "UzEPJEQF4W0", title: "The Law of Total Probability | Steve Brunton" },
  ],
  "What living things are and how they stay alive": [
    { youtube_id: "cQPVXrV0GNA", title: "Characteristics of Life | Amoeba Sisters" },
  ],
  "Living versus non-living things": [
    { youtube_id: "cQPVXrV0GNA", title: "Characteristics of Life | Amoeba Sisters" },
  ],
  "Levels of cell organisation": [
    { youtube_id: "EtWknf1gzKo", title: "Biological Levels in Biology: The World Tour | Amoeba Sisters" },
  ],
  "Taxonomy and the hierarchy of life": [
    { youtube_id: "DVouQRAKxYo", title: "Classification | Amoeba Sisters" },
  ],
  "Mendel’s experiments and genetic terms": [
    { youtube_id: "i-0rSv6oxSY", title: "Monohybrids and the Punnett Square Guinea Pigs | Amoeba Sisters" },
  ],
  "Grouped median and mode": [
    { youtube_id: "zjHfAhcU6kE", title: "Mean, Median, and Mode of Grouped Data & Frequency Distribution Tables Statistics | The Organic Chemistry Tutor" },
  ],
  "Frequency formulas and coefficient of variation": [
    { youtube_id: "yvKrZfvZWe0", title: "Mean, Variance & Standard Deviation of Grouped Data │ Statistics | GoTutor Math" },
  ],
  "Discrete and continuous measurements": [
    { youtube_id: "cz4nPSA9rlc", title: "Continuous vs Discrete Data | The Organic Chemistry Tutor" },
  ],
  "Integration by parts": [
    { youtube_id: "dqaDSlYdRcs", title: "Integration by Parts | Patrick J" },
  ],
  "Deterministic finite automata": [
    { youtube_id: "40i4PKpM0cI", title: "Deterministic Finite Automata (Example 1) | Neso Academy" },
  ],
  "Meaning, purpose and workflow": [
    { youtube_id: "XBJvKbHzLNE", title: "5 Steps to Statistical Analysis | Research Graduate" },
  ],
  "Descriptive, deductive and inductive reasoning": [
    { youtube_id: "46SFdvsdFK0", title: "Descriptive and Inferential Statistics | ChemComplete" },
    { youtube_id: "U2L_E3hsP-k", title: "Deductive vs Inductive Reasoning (4 Minute Explainer) | Social Science Explainer" },
  ],
  "Data, information and units": [
    { youtube_id: "ytkVmSlkPeI", title: "What's the difference between data and information? | Labour Market Information Council" },
  ],
  "Primary and secondary sources": [
    { youtube_id: "eFnzMywjFew", title: "Primary Data Vs Secondary Data (Easiest Explanation) | Helpful Professor Explains!" },
  ],
  "Choose a collection method": [
    { youtube_id: "upwN-psR6UY", title: "Data Collection Methods Explained with Examples | DouLkifl" },
  ],
  "Producers and users": [
    { youtube_id: "p6RibNWoSyg", title: "STA 758 (NSIS Lecture 1): Introduction to National and International Statistical Systems | Olusanya Olubusoye" },
  ],
  "Evaluate a published statistic": [
    { youtube_id: "DVCaGDIcfpU", title: "Misleading Statistics: How to Spot Four Traps | Math & Physics Made Simple" },
  ],
  "Preserve individual observations": [
    { youtube_id: "_7m0Q_m2ppg", title: "Statistics - How to make a stem and leaf plot | MySecretMathTutor" },
  ],
  "Harmonic and geometric means": [
    { youtube_id: "aZI53KyZa4g", title: "Every Type of Average Explained: Arithmetic, Geometric, Harmonic, and Quadratic Means | Simple Explanations by Dheirya Tyagi" },
  ],
  "Ranks and interpolation": [
    { youtube_id: "5YWR9aeMRUM", title: "INTRODUCTION TO STATISTICS: FORMULAE FOR QUARTILES, DECILES AND PERCENTILES FOR UNGROUPED DATA | My Learning Space by Abefe" },
  ],
  "Grouped quantiles and spread": [
    { youtube_id: "9zV3H-Dh0Sk", title: "Statistics: Quartiles of Grouped Data | Oninab Academy" },
    { youtube_id: "SfiTk5xdZQ4", title: "Statistics: Percentiles of Grouped Data | Oninab Academy" },
  ],
  "Range, absolute deviations and variance": [
    { youtube_id: "Cx2tGUze60s", title: "Measures of Variability (Variance, Standard Deviation, Range, Mean Absolute Deviation) | jbstatistics" },
  ],
  "Asymmetry and Pearson coefficients": [
    { youtube_id: "foPXn5rGD2M", title: "Statistics: Skewness and the Pearsons Coefficient | Linda Williams" },
  ],
  "Moments and kurtosis": [
    { youtube_id: "dy6W7tm2-UI", title: "Statistical Moments: Mean, Variation, Skewness, Kurtosis | DataMListic" },
  ],
  "Map outcomes to numbers": [
    { youtube_id: "0P5WRKihQ4E", title: "Introduction to Discrete Random Variables and Discrete Probability Distributions | jbstatistics" },
  ],
  "Discrete and continuous models": [
    { youtube_id: "dOr0NKyD31Q", title: "Discrete and continuous random variables | Khan Academy" },
  ],
  "Compute moments": [
    { youtube_id: "Vyk8HQOckIE", title: "The Expected Value and Variance of Discrete Random Variables | jbstatistics" },
  ],
  "Transform and combine variables": [
    { youtube_id: "77ro0bYVvtY", title: "Variance of a Linear Function of a Random Variable | Inexorable Videos" },
  ],
  "Events and axioms": [
    { youtube_id: "SkidyDQuupA", title: "Introduction to Probability, Basic Overview - Sample Space, & Tree Diagrams | The Organic Chemistry Tutor" },
    { youtube_id: "F8G24I4kj9o", title: "Axiomatic approach to Probability | Khan Academy India - English" },
  ],
  "Addition, complements and independence": [
    { youtube_id: "B1v9OeCTlu0", title: "Basics of Probability: Unions, Intersections, and Complements | jbstatistics" },
    { youtube_id: "mVnWMcehBA4", title: "Probability Rules! (Rules of Basic Probability) | Simpson_Math" },
  ],
  "Condition on the correct denominator": [
    { youtube_id: "TJcAJa-90Fk", title: "Conditional probability with two-way tables | Dr Adam T" },
  ],
  "Build a step distribution function": [
    { youtube_id: "T5UJ8QfsNUA", title: "The Discrete Cumulative Distribution Function (CDF) | Dr. Dylan Spicker" },
  ],
  "Read probabilities from jumps": [
    { youtube_id: "xGfgmohi_ow", title: "Cumulative Distribution Functions for Discrete Random Variables | Christina Knudson (Dr. Knudson)" },
  ],
  "Normalise a density": [
    { youtube_id: "chzg_L9BMRA", title: "Finding the constant k and distribution function of random variable from the given Density Function | ECE by MVK" },
  ],
  "Move between density and CDF": [
    { youtube_id: "1aFrMyZcnSw", title: "PDF to CDF- Cumulative Distribution Function (CDF)- Probability Density Function (PDF)- CDF from PDF | Engineering Made Easy" },
  ],
  "Recognise the model": [
    { youtube_id: "3dxZD_RnGGg", title: "An introduction to the Bernoulli and binomial distributions | Ben Lambert" },
  ],
  "Check sums and moments": [
    { youtube_id: "65n_v92JZeE", title: "The Poisson Distribution: Mathematically Deriving the Mean and Variance | jbstatistics" },
    { youtube_id: "hDlIfteBI6c", title: "S1 Lesson 10 - The Poisson Approximation of the Binomial Distribution | Bitwise Maths" },
  ],
  "Moments and finite population adjustment": [
    { youtube_id: "GCC1gjjQ5NY", title: "Hypergeometric Distribution - Mean and Variance | Shawn Parvini" },
  ],
  "Constant density on a finite interval": [
    { youtube_id: "-qt8CPIadWQ", title: "An Introduction to the Continuous Uniform Distribution | jbstatistics" },
  ],
  "Derive location and spread": [
    { youtube_id: "5n0Y1f4_Fdg", title: "Uniform Distribution Mean and Variance Proof | Boer Commander" },
  ],
  "Recognise a normal model": [
    { youtube_id: "iYiOVISWXS4", title: "An Introduction to the Normal Distribution | jbstatistics" },
  ],
  "Standardise and read areas": [
    { youtube_id: "4R8xm19DmPM", title: "Standardizing Normally Distributed Random Variables | jbstatistics" },
  ],
  "Locate the preliminary material": [
    { youtube_id: "zjHfAhcU6kE", title: "Mean, Median, and Mode of Grouped Data & Frequency Distribution Tables Statistics | The Organic Chemistry Tutor" },
  ],
  "Reconcile conventions before computing": [
    { youtube_id: "9ONRMymR2Eg", title: "The Sample Variance: Why Divide by n-1? | jbstatistics" },
    { youtube_id: "q9YupUH37NQ", title: "Inclusive vs. Exclusive Interquartile Range | PsychExamReview" },
  ],
  "Distinguish population, sample and design": [
    { youtube_id: "5qO3EDInPLE", title: "How to define population, sampling frame, sampling unit, sample | What's The Point?" },
  ],
  "Allocation and uncertainty": [
    { youtube_id: "S51pQXLW0IY", title: "Allocation of Sample Size in Stratified Sampling in 2021 | Asad International Academy" },
    { youtube_id: "E5wWzyJi2rU", title: "Mean and Standard Error of a Sampling Distribution of Sample Means | Math and Stats Help" },
  ],
  "Write hypotheses and select a tail": [
    { youtube_id: "DTBpks5e67U", title: "Hypothesis Testing - One Tailed and Two Tailed Tests | Learn2Stats" },
  ],
  "Match test structure to the data": [
    { youtube_id: "P83D-5F21DA", title: "Independent vs. Paired T-Tests: When To Use Each | Edge Math" },
  ],
  "Test association in a table": [
    { youtube_id: "L1QPBGoDmT0", title: "Chi-square Tests of Independence (Chi-square Tests for Two-Way Tables) | jbstatistics" },
  ],
  "Randomisation, replication and local control": [
    { youtube_id: "upelnMdjKPA", title: "Principles of Experimental Research Design: Randomization-Replication-Control | Management Tutorials" },
  ],
  "Association and scope of inference": [
    { youtube_id: "-y2BeI7xlnE", title: "Confounding, Correlation and Causation | Aggie Math" },
  ],
  "Define a sampling investigation": [
    { youtube_id: "JwKr2ipkm7c", title: "Sample, Sampling Unit and Sampling Frame | Just Like A Stream" },
  ],
  "Select at successive stages": [
    { youtube_id: "wvLyWESshkU", title: "Multistage Sampling: Definition, Examples | Stephanie Glen" },
  ],
  "Use quotas with their limitations": [
    { youtube_id: "jjGnRsdRUmk", title: "What is Quota Sampling: How to Use Quota Sampling | SurveySparrow" },
  ],
  "Use expert judgement appropriately": [
    { youtube_id: "XHAjsi1Voec", title: "Purposive Sampling: Definition, Examples | Stephanie Glen" },
  ],
  "Set the question before the test": [
    { youtube_id: "vmVg8lLBqus", title: "Null and Alternative Hypotheses in Statistics (7-8) | Research By Design" },
  ],
  "Interpret errors, power and p-values": [
    { youtube_id: "7mE-K_w1v90", title: "Type I Errors, Type II Errors, and the Power of the Test | jbstatistics" },
  ],
  "Choose z or t from assumptions": [
    { youtube_id: "vw2IPZ2aD-c", title: "Hypothesis tests on one mean: t test or z test? | jbstatistics" },
  ],
  "Follow a complete testing sequence": [
    { youtube_id: "xuItoKmd7iQ", title: "One Sample T Test for the Mean Example | Learn2Stats" },
  ],
  "Separate independent and paired designs": [
    { youtube_id: "6twJZKLqT5c", title: "Paired versus unpaired experimental design and t-Tests | David Metzler" },
  ],
  "Use an appropriate alternative": [
    { youtube_id: "2-ecXltt2vI", title: "Welch (Unpooled Variance) t Tests and Confidence Intervals: Introduction | jbstatistics" },
  ],
  "Test a single population proportion": [
    { youtube_id: "zyNHPgbmJc4", title: "Hypothesis Testing on One Population Proportion Example 1 | Jackson Fox" },
  ],
  "Compare two independent proportions": [
    { youtube_id: "OIYkOiQX3fk", title: "Inference for Two Proportions: An Example of a Confidence Interval and a Hypothesis Test | jbstatistics" },
  ],
  "Distinguish estimator, estimate and parameter": [
    { youtube_id: "Yqhei-_h5FE", title: "Estimates and Estimators: What are they (and how do they differ) | Dr. Dylan Spicker" },
  ],
  "Compare estimator properties": [
    { youtube_id: "AERMb-fkMWY", title: "Properties of Estimators | BIOS 6611" },
  ],
  "Interpret and construct intervals": [
    { youtube_id: "fOiYHksHGgM", title: "Estimating Mu When Sigma is Known | Math with Professor Jones" },
  ],
  "Proportions and differences": [
    { youtube_id: "hIZTAPUFcT8", title: "Confidence Interval for Difference Between Two Proportions | Zach's Math Zone" },
  ],
  "Plan sample size for a mean": [
    { youtube_id: "7zcbVaVz_P8", title: "Confidence Intervals for One Mean: Determining the Required Sample Size | jbstatistics" },
  ],
  "History and meaning of biology": [
    { youtube_id: "NdOEconjH_0", title: "The History of Biology (Biology) | Binogi International" },
  ],
  "Branches of biology and why they matter": [
    { youtube_id: "eTX6uCMM7SY", title: "Introduction to Biology: Branches, Scope, and Importance Explained! | Smart Science" },
  ],
  "Kingdom Monera": [
    { youtube_id: "vU3_cCdUQNI", title: "Kingdom Monera: Characteristics, Classification and Examples | A-Z SCIENCE" },
  ],
  "Kingdom Protista": [
    { youtube_id: "DaehcP7GkHI", title: "Kingdom Protista | MooMooMath and Science" },
  ],
  "Fungi, plants, and animals": [
    { youtube_id: "6dub9UGH10Y", title: "5 Kingdom Classification of Living Organisms | Khan Academy India - English" },
  ],
  "Diffusion": [
    { youtube_id: "jhszFBtBPoI", title: "Diffusion | Amoeba Sisters" },
  ],
  "Objects, classes and relationships": [
    { youtube_id: "6XrL5jXmTwM", title: "UML class diagrams | Lucid Software" },
    { youtube_id: "HtH8bjo1Cp4", title: "UML object diagram tutorial: How to build your own with Lucidchart | Lucid Software" },
  ],
  "Decision tables and process descriptions": [
    { youtube_id: "bn3sMTi3kEg", title: "Writing Decision Tables | RapidGenVideo" },
  ],
  "Alphabets, strings and languages": [
    { youtube_id: "tX8OCnzVJCw", title: "Theory of Computation: Formal Languages | EduFulness EFN" },
  ],
  "Nondeterminism and equivalent languages": [
    { youtube_id: "--CSVsFIDng", title: "Conversion of NFA to DFA | Neso Academy" },
  ],
  "Pushdown automata and Turing machines": [
    { youtube_id: "4ejIAmp_Atw", title: "Pushdown Automata (Introduction) | Neso Academy" },
    { youtube_id: "PvLaPKPzq2I", title: "Turing Machine - Introduction (Part 1) | Neso Academy" },
  ],
  "E-commerce participants and transactions": [
    { youtube_id: "JgOWV-8C4Xs", title: "Types of E-Commerce Explained | The Learning Studio" },
  ],
  "Electronic payments and trust": [
    { youtube_id: "hWQCiO04CXk", title: "Payment Gateway, Payment Processor and Payment Security Explained | ByteMonk" },
  ],
  "Arrays and indexed access": [
    { youtube_id: "Pk34JbO9SbE", title: "Arrays Explained: Why Access Is O(1) and Inserting Is Slow | Aplusplus" },
  ],
  "Linked lists and references": [
    { youtube_id: "N6dOwBde7-M", title: "Learn Linked Lists in 13 minutes | Bro Code" },
    { youtube_id: "F8AbOfQwl1c", title: "Linked lists in 4 minutes | Michael Sambol" },
  ],
  "Stacks, queues and removal order": [
    { youtube_id: "fT8bBRb_PEc", title: "Stack vs Queue: LIFO vs FIFO Explained with Real Examples | Fun with Learning Technology" },
  ],
  "Binary search and hashing": [
    { youtube_id: "hDn8iOc30Tk", title: "Binary Search Algorithm - Computerphile | Computerphile" },
    { youtube_id: "KyUTuwz_b7Q", title: "Hash Tables and Hash Functions | Computer Science Lessons" },
  ],
  "Operating systems as resource managers": [
    { youtube_id: "vBURTt97EkA", title: "Introduction to Operating Systems | Neso Academy" },
  ],
  "Processes, threads and scheduling": [
    { youtube_id: "OrM7nZcxXZU", title: "Process Management (Processes and Threads) | Neso Academy" },
    { youtube_id: "EWkQl0n0w5M", title: "Introduction to CPU Scheduling | Neso Academy" },
  ],
  "Deadlocks and resource allocation": [
    { youtube_id: "23xp51q2LP0", title: "deadlock characterization part 1 | Sudhakar Atchala" },
  ],
  "Perception, reasoning, learning and action": [
    { youtube_id: "uMWaOv9-oHo", title: "Intelligence composed of: AI | Education 4u" },
  ],
  "Intelligent agents and environments": [
    { youtube_id: "fCSvGlhl7sA", title: "Agents & Environments Sensor Percept Actions and Actuator in Artificial Intelligence Mahesh Huddar | Mahesh Huddar" },
    { youtube_id: "_b8o2DvMdis", title: "AI - Ch02 - Intelligent Agents | Badri Adhikari" },
  ],
  "Knowledge representation and semantic networks": [
    { youtube_id: "ApJb1mh18sE", title: "Semantic Networks in Artificial Intelligence with Examples | T V Nagaraju Technical" },
  ],
  "Innovation and product development": [
    { youtube_id: "uKGFP2qxKm0", title: "What is New Product Development (NPD)? And How to Do it... | Online PM Courses - Mike Clayton" },
  ],
  "Feasibility, ethics and new ventures": [
    { youtube_id: "nxOXXDmEf00", title: "What is Feasibility Study? | ThePrefectBA" },
  ],
  "Identifying and preserving digital evidence": [
    { youtube_id: "9sJkM0bUF3c", title: "What is chain of custody and why is it important for digital evidence? | eyeWitness to Atrocities" },
  ],
  "Digital evidence and its challenges": [
    { youtube_id: "WDOwYuRIY2E", title: "Order of Volatility - CompTIA Security+ SY0-401: 2.4 | Professor Messer" },
  ],
  "Forensic investigation and reporting": [
    { youtube_id: "kKIruepUeX0", title: "The Digital Forensics Process: From Collection to Analysis | FortMesa" },
    { youtube_id: "y4KtjevYZ7s", title: "How to Write a Digital Forensics Report That Holds Up to Scrutiny | Joshua Moses Cybertrace Foundation" },
  ],
  "Data, information and databases": [
    { youtube_id: "ytkVmSlkPeI", title: "What's the difference between data and information? | Labour Market Information Council" },
    { youtube_id: "6Iu45VZGQDk", title: "Introduction to Database Management Systems | Neso Academy" },
  ],
  "File systems and database management": [
    { youtube_id: "U5Gg9R-Dc0Q", title: "File System vs. Database Management System | Neso Academy" },
  ],
  "Simplex, half-duplex and full-duplex": [
    { youtube_id: "RzAXEQ4XsSI", title: "Simplex, Half-Duplex and Full-Duplex Communication | ALL ABOUT ELECTRONICS" },
  ],
  "Serial transmission and synchronisation": [
    { youtube_id: "SLjjgjp2bAA", title: "Synchronous and Asynchronous Transmission | MrBrownCS" },
  ],
  "Layered networks and error detection": [
    { youtube_id: "3up1FsVRUfE", title: "The OSI Model and TCP/IP: Explained | CBT Nuggets" },
    { youtube_id: "Hms8yylfuOg", title: "CN 10 : Error Detection & Correction Methods | CS & IT Tutorials by Vrushali 👩‍🎓" },
  ],
  "Indices and changes of base": [
    { youtube_id: "Xv6nkPEHl7U", title: "Laws of Indices: How Do Negative and Fractional Powers Work? | Maths Academy" },
    { youtube_id: "fJrMsmenPIQ", title: "Rewriting two exponents to the same base so you can use the one to one property to solve | Brian McLogan" },
  ],
  "Logarithms and domain checks": [
    { youtube_id: "bj5dXgqe_JI", title: "Solving Logarithmic Equations (Including Extraneous Solutions/Restrictions) • [8.4b] PRE-CALCULUS 12 | the AllAroundMathGuy" },
  ],
  "Surds conjugates and radical equations": [
    { youtube_id: "nGMfH1blU_g", title: "Surds lesson 8 - Rationalising denominators using conjugates | Eddie Chan" },
    { youtube_id: "0KdObQUofJU", title: "Solve Square Root Equations with Extraneous Solutions | Eat Pi" },
  ],
  "Quadratic roots and inequalities": [
    { youtube_id: "kBSj35rik8w", title: "How To Find The Sum and Product of the Roots of a Quadratic Equation - Algebra | The Organic Chemistry Tutor" },
    { youtube_id: "vBm9-aMWJfc", title: "Solving Quadratic Inequalities (the easy way!) | vinteachesmath" },
  ],
  "Arithmetic and geometric progressions": [
    { youtube_id: "Tj89FA-d0f8", title: "Sequences and Series (Arithmetic & Geometric) Quick Review | Mario's Math Tutoring" },
  ],
  "How induction works": [
    { youtube_id: "GdM_iA1Zek4", title: "Intro to Mathematical Induction | Dr. Trefor Bazett" },
  ],
  "Sum of the first n integers": [
    { youtube_id: "cdxEmTYM5Bg", title: "Induction Proof for Sum of first n Natural Numbers (1+2+3+...+n) | Wrath of Math" },
  ],
  "Squares and odd-number sums": [
    { youtube_id: "JiBd5yyYfUE", title: "Mathematical Induction Proof for the Sum of Squares | The Math Sorcerer" },
    { youtube_id: "-Oz6lilDSNk", title: "Proof by Induction: Example 1 (sum of odds) | Dr. Yorgey's videos" },
  ],
  "Geometric sums by induction": [
    { youtube_id: "NFIymrfOkDU", title: "Proof of Sum of Geometric Series Formula (using proof by induction) | Tulla Maths" },
  ],
  "Real-number families": [
    { youtube_id: "0M8isaEu1EU", title: "Number Systems (Natural, Integer, Rational, Irrational, & Real Numbers) | MrBrownCS" },
  ],
  "Rational and irrational numbers": [
    { youtube_id: "hNk2xr4MUS8", title: "Rational and Irrational Numbers | The Organic Chemistry Tutor" },
  ],
  "Comparing real numbers": [
    { youtube_id: "j-JEAiC8tWM", title: "8.2D Compare and Order Real Numbers l Math with Ms. Huang | Alanya Giannetto" },
  ],
  "Properties of real numbers": [
    { youtube_id: "Ax3kefkdEP8", title: "Using Properties of Real Numbers: Commutative, Associative, Distributive, Inverse, and Identity | Minute Math" },
  ],
  "Order of operations": [
    { youtube_id: "dAgfnK528RA", title: "Math Antics - Order Of Operations | mathantics" },
  ],
  "Variables and expressions": [
    { youtube_id: "rIzLVJvbgIA", title: "Common Core Algebra I.Unit .Lesson .Variables and Expressions | eMATHinstruction" },
  ],
  "Solving one-step equations": [
    { youtube_id: "vcHDBPZ4Sj8", title: "Solving One-Step Equations | Kate's Math Lessons" },
  ],
  "Equations with rational numbers": [
    { youtube_id: "m27OXya-cr0", title: "Solving One-Step Equations with Rational Coefficients | Wrestle with Math" },
  ],
  "Sequences, series and sigma notation": [
    { youtube_id: "kj4RJ4xHnTY", title: "Series, Sums, and Sigma Notation | David Smeeth's Math Videos" },
  ],
  "Arithmetic sequences and nth terms": [
    { youtube_id: "PStn9zHgXHU", title: "How To Find The Nth Term of an Arithmetic Sequence | The Organic Chemistry Tutor" },
  ],
  "Arithmetic series and means": [
    { youtube_id: "XZJdyPkCxuE", title: "Arithmetic Sequences and Arithmetic Series - Basic Introduction | The Organic Chemistry Tutor" },
    { youtube_id: "qghDTPCZNiw", title: "Arithmetic mean - Insert n arithmetic means between two given number - solved example | MathsSmart" },
  ],
  "Geometric sequences and finite sums": [
    { youtube_id: "zRKZ0-kOUZM", title: "Geometric Series and Geometric Sequences - Basic Introduction | The Organic Chemistry Tutor" },
  ],
  "Geometric means and infinite sums": [
    { youtube_id: "rnYt0UL2URI", title: "Insert Two Geometric Means (GM) Between Two Numbers | LearnAndGrow.online" },
    { youtube_id: "MXn7IXYrRdI", title: "Converging Geometric Series and the Infinite Sum of a Geometric Sequence | Radford Mathematics" },
  ],
  "Test an even function": [
    { youtube_id: "5B04EB8MV_U", title: "How to Algebraically Show That a Function is Even | Brian McLogan" },
  ],
  "Test an odd function": [
    { youtube_id: "UYMlHmluO1U", title: "Larn How to Determine Algebraically If a Function is Odd or Not | Brian McLogan" },
  ],
  "Evaluate a polynomial limit": [
    { youtube_id: "NswmsBaFkOM", title: "How To Find The Limit of a Polynomial Function - Calculus | The Organic Chemistry Tutor" },
  ],
  "Differentiate a power": [
    { youtube_id: "9Yz-RCdS2Tg", title: "The Power Rule For Derivatives | The Organic Chemistry Tutor" },
  ],
  "Explain the constant rule": [
    { youtube_id: "cyn6CDnAlcA", title: "The Constant Rule For Derivatives | The Organic Chemistry Tutor" },
  ],
  "Standard antiderivatives": [
    { youtube_id: "e1nxhJQyLYI", title: "Basic Integration... How? (NancyPi) | NancyPi" },
  ],
  "Integration by substitution": [
    { youtube_id: "98e3gWSrKnE", title: "Integration By Substitution: Antiderivatives | MathDoctorBob" },
  ],
  "Repeated integration by parts": [
    { youtube_id: "ODdk2TybmsU", title: "Integral of x^2 e^x: Integration Walkthrough (Parts Twice) | Yacine Koucha" },
  ],
  "Cyclic integration by parts": [
    { youtube_id: "Xa0kNcSWbpI", title: "Cyclical integration by parts (MathsCasts) | Swinburne Commons" },
  ],
  "Partial fractions with distinct linear factors": [
    { youtube_id: "bKgbnWcUyEE", title: "Integration By Partial Fractions (distinct linear factors) | bprp calculus basics" },
  ],
  "Repeated factors and irreducible quadratics": [
    { youtube_id: "WcC2KoIDaok", title: "Partial fractions integral with irreducible quadratic and repeated linear factor 1/((x^2+1)(x+1)^2) | Zak's Lab" },
  ],
  "Reduction formulas for exponential integrals": [
    { youtube_id: "IICz-AoPDZg", title: "Reduction formula Integral of x^n e^ax | Math Geeks" },
  ],
  "Reduction formulas for trigonometric products": [
    { youtube_id: "0FyZ7FlPMhw", title: "52. Reduction Formula - Integration of Sin^mx Cos^nx (Part-1) | Ally Learn" },
  ],
  "Partial derivatives: hold other variables fixed": [
    { youtube_id: "3el8XsxI6C8", title: "How to find Partial Derivative of a function | Tambuwal Maths Class" },
  ],
  "Sum, product and quotient rules for partial derivatives": [
    { youtube_id: "WOW8DAlJJWc", title: "Partial Derivatives: Product Rule | Math Tutorials" },
    { youtube_id: "JHP3L9kuhf0", title: "How to use the Quotient Rule to Find Both First Order Partial Derivatives of f(x, y) = xy/(x + y) | The Math Sorcerer" },
  ],
  "Chain rule and second partial derivatives": [
    { youtube_id: "aPV4IHgB46k", title: "The chain rule for functions of 2 variables (MathsCasts) | Swinburne Commons" },
    { youtube_id: "0DibKlH5g1Q", title: "Multivariable Calculus 1.3.4 - Second Partial Derivatives and Clairaut's Theorem | The Tutor Wizard Inc." },
  ],
  "Implicit differentiation of related variables": [
    { youtube_id: "XzUaKKh_PTk", title: "Implicit Differentiation Explained Clearly: 8 Examples You Can Actually Follow | The Math Standard" },
  ],
  "Maclaurin series and binomial expansion": [
    { youtube_id: "Igj88GKARxQ", title: "11_3 Binomial Series | Katie Lucero" },
  ],
  "Maclaurin expansion of sine": [
    { youtube_id: "mPY6ACPSRoM", title: "Maclaurin Series Expansion of sin (x) & Application | Functions & Calculus by Professor Calculish" },
  ],
  "Taylor expansion about a nonzero point": [
    { youtube_id: "8XDxDMcgh0g", title: "The Taylor Series for f(x) = ln(x) at x = 1 | MathDoctorBob" },
  ],
  "Stationary points and the second derivative test": [
    { youtube_id: "N47oyefypFM", title: "How To Find Local Max/Min Values & Inflection Points Using 2nd Derivative Test ( Calculus 1 ) | That One Math Chick" },
  ],
  "Inflection points require a change of concavity": [
    { youtube_id: "OhqNbQi9QPk", title: "Concavity, Inflection Points, and Second Derivative | The Organic Chemistry Tutor" },
  ],
  "Domains of real functions": [
    { youtube_id: "cJ4sORDTDXs", title: "How To Find The Domain of a Function - Radicals, Fractions and Square Roots- Interval Notation | Solution hub Academy" },
  ],
  "Continuity and epsilon-delta limits": [
    { youtube_id: "ZBUBoqHEoE4", title: "Limits and Continuity: Epsilon Delta Proofs | djdmath" },
    { youtube_id: "O98eOlHyWmQ", title: "This is the Epsilon Delta Definition of Continuity | Wrath of Math" },
  ],
  "Successive and nth derivatives": [
    { youtube_id: "TqM8fZcFOOA", title: "7.1 Leibnitz's theorem and nth derivatives (FP1 - Chapter 7: Methods in calculus) | Hinds Maths" },
    { youtube_id: "uqWtHST48kM", title: "Find the Nth Derivative of 1/x | Tambuwal Maths Class" },
  ],
  "Rolle and mean value theorems": [
    { youtube_id: "0jiVRRKmGoE", title: "Rolle's Theorem Explained and Mean Value Theorem For Derivatives - Examples - Calculus | The Organic Chemistry Tutor" },
  ],
  "Limits and continuity in two variables": [
    { youtube_id: "hSM2FFLmBDM", title: "Multivariable limits and continuity | Dr. Bevin Maultsby" },
  ],
  "Euler theorem for homogeneous functions": [
    { youtube_id: "YJj-vGEeq_0", title: "Euler’s Theorem on Homogeneous Functions | AISSMS INSTITUTE OF INFORMATION TECHNOLOGY - IOIT" },
  ],
  "Total derivatives along a curve": [
    { youtube_id: "9yCtWfI_Vjg", title: "The Multi-Variable Chain Rule: Derivatives of Compositions | Dr. Trefor Bazett" },
  ],
  "Jacobians and coordinate changes": [
    { youtube_id: "YqMelRryG8U", title: "Oxford Calculus: Jacobians Explained | Tom Rocks Maths" },
  ],
  "Two-variable stationary point classification": [
    { youtube_id: "C8ec_NQB-B0", title: "Local Max, Min and Saddle Points - Full Example Explained | Dr. Weselcouch" },
  ],
  "Propositional logic": [
    { youtube_id: "AVl3wK2yTEc", title: "Propositional Logic: The Complete Crash Course | TrevTutor" },
  ],
  "Predicate logic": [
    { youtube_id: "gyoqX0W-NH4", title: "PREDICATE LOGIC and QUANTIFIER NEGATION - DISCRETE MATHEMATICS | TrevTutor" },
  ],
  "Sets and set operations": [
    { youtube_id: "4TlCToZZ5gA", title: "SET OPERATIONS - DISCRETE MATHEMATICS | TrevTutor" },
    { youtube_id: "YlKDp03Kg68", title: "The Principle of Inclusion-Exclusion (8.5.1) | SawFin Mathematics" },
  ],
  "Functions": [
    { youtube_id: "bZred_Ksz2k", title: "INJECTIVE, SURJECTIVE, and BIJECTIVE FUNCTIONS - DISCRETE MATHEMATICS | TrevTutor" },
  ],
  "Sequences and summation": [
    { youtube_id: "w9zIex42wnY", title: "Summations and Sigma Notation (2.4.3) | SawFin Mathematics" },
    { youtube_id: "Tj89FA-d0f8", title: "Sequences and Series (Arithmetic & Geometric) Quick Review | Mario's Math Tutoring" },
  ],
  "Set-counting and finite functions from the discrete-structures quiz": [
    { youtube_id: "wLNpW2NEQhM", title: "Counting: Find the Number of Functions and Bijective Functions (Discrete Math) | Mathispower4u" },
    { youtube_id: "YlKDp03Kg68", title: "The Principle of Inclusion-Exclusion (8.5.1) | SawFin Mathematics" },
  ],
  "Seventh-day Adventist philosophy of education": [
    { youtube_id: "F-olPT79cgA", title: "Does Seventh-day Adventist Education Make a Difference? | Seventh-day Adventist Church" },
    { youtube_id: "2zbAQR73iAI", title: "Essential Elements in the Philosophy of Adventist Education | Hartland College" },
  ],
  "The strength of wholistic education": [
    { youtube_id: "NiIgMu15HeE", title: "Chapter 1 - Source and Aim of True Education | EllenWhiteAudio - English" },
    { youtube_id: "W_BtTWZ4BG0", title: "Chapter 50 - What Comprises True Education? | Ants Talents - Family & Health Ministries" },
  ],
  "Christian curriculum design and instruction": [
    { youtube_id: "bTM-qZ4djrs", title: "Biblical Integration in Lesson Plans and in Life | The King's Academy, WPB, FL" },
    { youtube_id: "T_gL20A93yc", title: "Education _Chapter 6_Illustrations: The Schools of the Prophet | Eil -Ju (Jimmy Ketraban)" },
  ],
  "Truth and knowledge theories": [
    { youtube_id: "aTPIFNJlwXc", title: "Epistemology: Three types of knowledge, Three theories of Truth | Richard Hammerud" },
  ],
  "Traditional schools of philosophy and education": [
    { youtube_id: "bFdbxmkKOb8", title: "Idealism, Realism, Pragmatism, and Existentialism | JOBELATION" },
    { youtube_id: "cFY2zaQ39c0", title: "IDEALISM PHILOSOPHY OF EDUCATION | Jessie Roces Agudo Ed.D" },
  ],
  "Definitions and etymology of education": [
    { youtube_id: "sv5hK4crIRc", title: "What is Meaning of Education? | SimplyInfo" },
  ],
  "UNESCO, domains and the three Hs": [
    { youtube_id: "rKKGJjRkvXY", title: "Cognitive, Affective, and Psychomotor domains of learning Head, Heart, and Hands | Alisha Cordell" },
    { youtube_id: "yzsortPfWHo", title: "Four Pillars of Education | BRIGHT IDEAS of HJD" },
  ],
  "Philosophers on education": [
    { youtube_id: "WXchccLf1Vo", title: "Plato’s Philosophy of Education | PHILO-notes" },
    { youtube_id: "MVAQVAaBAbc", title: "Aristotle's Philosophy of Education: Key Concepts | PHILO-notes" },
    { youtube_id: "6jEd7GtpVlY", title: "Rousseau’s Philosophy of Education | PHILO-notes" },
    { youtube_id: "JOt0QNxHCG4", title: "John Dewey: Democracy and Education | CEE Video Channel" },
  ],
  "Branches and the meaning of philosophy": [
    { youtube_id: "i_oD6Tq8VbQ", title: "Branches of Philosophy | maximilian kikwembe" },
  ],
  "Bloom's taxonomy": [
    { youtube_id: "NjOa6l4GFJA", title: "Bloom's Taxonomy In 5 Minutes | Simplilearn" },
  ],
  "Behaviourism": [
    { youtube_id: "xvVaTy8mQrg", title: "Behaviorism: Pavlov, Watson, and Skinner | Alana Snow" },
  ],
  "Java declarations, identifiers and evaluation": [
    { youtube_id: "1C9f4mqDDlY", title: "Identifiers in Java | Neso Academy" },
    { youtube_id: "R7Y6HmaacFs", title: "Java Beginner Course - Arithmetic, Operators, and Expressions | That Coding Guy" },
  ],
  "Programming paradigms, Java strings and numeric types": [
    { youtube_id: "snALY16Iis0", title: "Procedural, Object Oriented and Functional Programming Explained | Coding with Tom" },
    { youtube_id: "Ntl3DxhyrQQ", title: "Useful string methods in Java! | Bro Code" },
    { youtube_id: "2SDFvqt6mkk", title: "Primitive Data Types (Java Tutorial) | Bill Barnum" },
  ],
  "Java program repair, casting and flowcharts": [
    { youtube_id: "H-r7pezMhMQ", title: "Java Tutorial 3 - Java Programming Errors - Syntax, Runtime and Logic Errors | Ken" },
    { youtube_id: "ey885eSgtmc", title: "5.13 : Widening and Narrowing — [Abdul Bari] Java Course | Hacktrickz" },
    { youtube_id: "rjZhWJlGulw", title: "Fundamentals of Programming - Flow Charts | GeeksforGeeks" },
  ],
  "SDLC, software processes and products": [
    { youtube_id: "i-QyW8D3ei0", title: "Software Development Lifecycle in 9 minutes! | Software Automation" },
    { youtube_id: "glwadLsKjhQ", title: "Software Development Models (Waterfall, Agile Scrum, Agile Kanban) | Our Kaleidoscope Journey" },
  ],
  "Requirements, UML and testing": [
    { youtube_id: "zCX-N1H8Vps", title: "Functional and Nonfunctional Requirements - Georgia Tech - Software Development Process | Udacity" },
    { youtube_id: "4emxjxonNRI", title: "UML use case diagrams: Everything you need to know | Lucid Software" },
    { youtube_id: "Nioj1TjaRKk", title: "Levels of Software Testing | TestingDocs" },
  ],
  "Feasibility, engineering roles and quality": [
    { youtube_id: "47ssXvPjIuY", title: "Systems Analysis & Design - Ch 1 - Feasibility Analysis | Jordan Barlow" },
    { youtube_id: "TWX2w1pUKQg", title: "Software Quality Attributes Explained for Beginners | Topictrick" },
  ],
  "Security goals, risk, least privilege and response": [
    { youtube_id: "RUZlNJR_szY", title: "What is the CIA triad and why is it important? | GRC Solutions" },
    { youtube_id: "130ioey4isw", title: "Principle of Least Privilege (POLP) Explained Simply | Heimdal®" },
    { youtube_id: "5WBwXyHooMA", title: "What Is Incident Response in Cybersecurity? CSIRT Roles, IRP, and Response Lifecycle Explained | Correlation One" },
  ],
  "Network models, firewalls and common threats": [
    { youtube_id: "3up1FsVRUfE", title: "The OSI Model and TCP/IP: Explained | CBT Nuggets" },
    { youtube_id: "kDEX1HXybrU", title: "What is a Firewall? | PowerCert Animated Videos" },
    { youtube_id: "7SMDOq_KxB0", title: "What Are The Most Common Cybersecurity Threats? | Global Insights 24" },
  ],
  "Cryptography, authentication and wireless security": [
    { youtube_id: "2MxbWGz-gKA", title: "Symmetric vs Asymmetric Encryption Explained: Public Key Cryptography Basics | PM Expert" },
    { youtube_id: "tFv101qURKE", title: "What is Multi-factor Authentication | HID" },
    { youtube_id: "WZaIfyvERcA", title: "WiFi (Wireless) Password Security - WEP, WPA, WPA2, WPA3, WPS Explained | PowerCert Animated Videos" },
  ],
  "Performance and the stored-program computer": [
    { youtube_id: "0DRMrOorfmE", title: "The Von Neumann architecture | mipalgu" },
    { youtube_id: "5ayaVunXFUY", title: "CPU Performance Parameters in COA: Average CPI, MIPS, and Execution Time | Engineering Funda" },
  ],
  "CPU registers and bitwise operations": [
    { youtube_id: "LO4ige_j1Ig", title: "Special-Purpose Registers (PC, ACC, MAR and MDR) | MrBrownCS" },
    { youtube_id: "igIjGxF2J-w", title: "Bitwise Operators and WHY we use them | Alex Hyett" },
  ],
  "Feasibility, fact-finding and information-system components": [
    { youtube_id: "47ssXvPjIuY", title: "Systems Analysis & Design - Ch 1 - Feasibility Analysis | Jordan Barlow" },
    { youtube_id: "thik0JWf8mc", title: "System Analysis ~ Fact Finding | Lim Jet Wee" },
    { youtube_id: "cPLR9cKM73U", title: "Components of Information Systems | The Learning Studio" },
  ],
  "Number representation, BCD and two’s complement": [
    { youtube_id: "7FQiRcLjgO0", title: "Number System Conversion: Binary, Octal, Hex | Kwickprep" },
    { youtube_id: "0rLiYpy2CqQ", title: "Binary Coded Decimal (BCD) Code | Neso Academy" },
    { youtube_id: "4qH4unVtJkE", title: "Twos complement: Negative numbers in binary | Ben Eater" },
  ],
  "Boolean algebra, truth tables and simplification": [
    { youtube_id: "kh1jlQD252Y", title: "Truth Table to Boolean Expression | Steven Miller" },
  ],
  "Logic gates and integrated circuits": [
    { youtube_id: "YjQSDgCDcYU", title: "Logic Gates, Boolean Logic & Truth Tables Explained | Webronaq" },
    { youtube_id: "UFHykNx4j5w", title: "Classification of ICs Based on Scale of Integration | SRS ECE ACADEMY" },
  ],
  "Hardware you can identify": [
    { youtube_id: "vG_qmtdBPTU", title: "Hardware vs. Software: Computer Science Basics | LearnFree" },
    { youtube_id: "IkH7qDaWzSU", title: "Hardware vs Software: What’s the Difference? | Begrepen be" },
  ],
  "How software directs hardware": [
    { youtube_id: "xnyFYiK2rSY", title: "How Computers Work: Hardware and Software | CodeAI" },
  ],
  "Bringing paper into a computer": [
    { youtube_id: "or8AcS6y1xg", title: "Optical Character Recognition (OCR) | IBM Technology" },
    { youtube_id: "MuJg7u6XM0E", title: "Input and Output Devices Explained | HOWlogy" },
  ],
  "Why graphics processors exist": [
    { youtube_id: "LfdK-v0SbGI", title: "GPUs: Explained | IBM Technology" },
    { youtube_id: "Axd50ew4pco", title: "CPU vs GPU: Simply Explained | TechPrep" },
  ],
  "Following sound through a system": [
    { youtube_id: "Ibrf6LHloGc", title: "Digital Audio Explained | Computer Science Lessons" },
    { youtube_id: "3N5kgvbUm6M", title: "How is sound converted to a digital signal? | Aperion Audio" },
  ],
  "Describe the system before building it": [
    { youtube_id: "b5tVT3n9aec", title: "Structured Anlysis Process Modeling (OO Systems Analysis Appendix A) | Brian Green" },
    { youtube_id: "P5tayiDr24A", title: "Data Flow Diagrams (DFDs) | MrBrownCS" },
  ],
  "Choose the system boundary": [
    { youtube_id: "-XYkPZp1po8", title: "Context Diagram and Diagram 0 | Programmer 2020" },
    { youtube_id: "YM1BDS3J1co", title: "1-03 External Entities on DFDs | Graham Mansfield (gdmAtStaffs)" },
  ],
  "Follow the movement of data": [
    { youtube_id: "P5tayiDr24A", title: "Data Flow Diagrams (DFDs) | MrBrownCS" },
    { youtube_id: "6VGTvgaJllM", title: "Data Flow Diagrams - What is DFD? Data Flow Diagram Symbols and More | SmartDraw" },
  ],
  "Processes transform information": [
    { youtube_id: "6VGTvgaJllM", title: "Data Flow Diagrams - What is DFD? Data Flow Diagram Symbols and More | SmartDraw" },
    { youtube_id: "P5tayiDr24A", title: "Data Flow Diagrams (DFDs) | MrBrownCS" },
  ],
  "Data stores connect activities over time": [
    { youtube_id: "P5tayiDr24A", title: "Data Flow Diagrams (DFDs) | MrBrownCS" },
    { youtube_id: "6VGTvgaJllM", title: "Data Flow Diagrams - What is DFD? Data Flow Diagram Symbols and More | SmartDraw" },
  ],
  "Give content meaningful structure": [
    { youtube_id: "X4sClFRMJ00", title: "HTML & CSS for Absolute Beginners: What is HTML? | Kevin Powell" },
  ],
  "Separate presentation from content": [
    { youtube_id: "gT0Lh1eYk78", title: "HTML, CSS, JavaScript Explained [in 4 minutes for beginners] | Danielle Thé" },
    { youtube_id: "DHGhFJZLKMs", title: "What is HTML, CSS, and JavaScript? | Tiff In Tech" },
  ],
  "The browser is a client": [
    { youtube_id: "hJHvdBlSxug", title: "How The Web Works - The Big Picture | Academind" },
    { youtube_id: "eesqK59rhGA", title: "The Http and the Web: Http Explained | The TechCave" },
  ],
  "The server answers requests": [
    { youtube_id: "eesqK59rhGA", title: "The Http and the Web: Http Explained | The TechCave" },
    { youtube_id: "xv0Be4QfkH0", title: "Web Application Architecture: Full Request-Response Lifecycle | ByteMonk" },
  ],
  "Read a resource address": [
    { youtube_id: "ucCNOn1MkEs", title: "What Is a URL? Parts of a URL Explained for Beginners | LearnFree" },
    { youtube_id: "fOCDhYi-5rQ", title: "What is a URL and its Components? Understanding how it works. | Computing & Coding" },
  ],
  "Simulation Languages and Their Applications": [
    { youtube_id: "op2IObLmNGY", title: "Modeling and Simulation Software Selection | MOSIMTEC" },
    { youtube_id: "UElJEW_cO10", title: "Simulation: General Purpose Simulation Software (GPSS) | RANJI RAJ" },
  ],
  "Understanding the library": [
    { youtube_id: "V3N3v9H0_mc", title: "GST 104 Module 1 Unit 1 Small: Types of Library | Obhajajie Juliet Inegbedion" },
    { youtube_id: "HEMSwFbsB_w", title: "Types of Libraries: The Concept of a Library | MyDan GST NOUN" },
  ],
  "Library-use instruction": [
    { youtube_id: "fLZJxa9qZs0", title: "User Education | Learning With Abid Hussain" },
    { youtube_id: "AReY5xkgJVk", title: "User Education and Information Literacy IGNOU BLIS Unit - 11 | E Gurukul LIS" },
  ],
  "Why information literacy matters": [
    { youtube_id: "7nJkcqXhmBc", title: "Why Information Literacy Matters Today | Kali College Librarian" },
    { youtube_id: "CGj-9l4khQo", title: "Introduction to Information Literacy | Greenley Library, SUNY Farmingdale State College" },
  ],
  "Functions and importance of libraries": [
    { youtube_id: "uV0K8jgddzo", title: "Library and You with Dr. (Mrs) Bola Atulomah, University Librarian Adeleke University Ede. | Library and You" },
    { youtube_id: "V3N3v9H0_mc", title: "GST 104 Module 1 Unit 1 Small: Types of Library | Obhajajie Juliet Inegbedion" },
  ],
  "Technical services": [
    { youtube_id: "1es4U7XlNrA", title: "LIBRARY CATALOGUING: Types | IGNOU BLIS, CLIS & MLIS : Bell Library" },
    { youtube_id: "Vq_nXCKqvvI", title: "Library of Congress Classification: How books are organized in Academic Libraries | Binghamton University Libraries" },
    { youtube_id: "FYD1S9lrHxo", title: "Library & Information Services - Bindery Services | UON Library & Information Services" },
  ],
  "Readers’ services": [
    { youtube_id: "P26eX4OozU0", title: "Unit 3 - Circulation Services | E Gurukul LIS" },
    { youtube_id: "_S7nmDX4KOA", title: "GST 104 Module 1 Unit 2 Small: Library Services | Obhajajie Juliet Inegbedion" },
  ],
  "History of libraries": [
    { youtube_id: "cfTy5tPUb84", title: "The History of Libraries | Somewhat Scientific" },
    { youtube_id: "r3GKoMBRHqc", title: "William Whyte on the History of Libraries | University of Oxford" },
  ],
  "Catalogues and information sources": [
    { youtube_id: "3vG4xtFwGQg", title: "Library catalog Basics | ISU Libraries" },
    { youtube_id: "6sylTfkjydE", title: "Types of Information Sources | CSUN University Library" },
  ],
  "Understand dialogue": [
    { youtube_id: "YJaeJz9jQU8", title: "What is Interreligious Dialogue? | KAICIID" },
    { youtube_id: "YuPTwxkLUvg", title: "Understanding Interfaith Dialogue: Bridging Faiths and Cultures | Speak Fluent English Now" },
  ],
  "Listen respectfully": [
    { youtube_id: "fsdBFEAO4Z4", title: "One Family/Two Faiths Part Two: Navigating Tough Conversations | Freedom Forum" },
    { youtube_id: "PbKfe583xrs", title: "What is Active Listening? (Easy Explanation) | Helpful Professor Explains!" },
  ],
  "Find common ground": [
    { youtube_id: "7JGNPX3b5LQ", title: "To narrow toxic divides, students build bridges between faiths | PBS NewsHour" },
  ],
  "Keep topic and claim distinct": [
    { youtube_id: "MlB64xRFntI", title: "Religion and Mental Health | Tanenbaum" },
  ],
  "Examine digital religious life": [
    { youtube_id: "Mu2zBeeLIEA", title: "Digital Religion: Technology Reshaping Religious Practices and Communities | RSIS NTU" },
  ],
  "Arguments about the existence of God": [
    { youtube_id: "vS1H2IkzCh4", title: "4 Arguments for the Existence of God | The Generalist Papers" },
    { youtube_id: "TgisehuGOyY", title: "Aquinas & the Cosmological Arguments: Crash Course Philosophy | CrashCourse" },
    { youtube_id: "s06w4pXvUyk", title: "The Teleological Argument (Argument for the Existence of God) | Philosophy Vibe" },
  ],
  "Levels of cognitive, affective and psychomotor learning": [
    { youtube_id: "rKKGJjRkvXY", title: "Cognitive, Affective, and Psychomotor domains of learning Head, Heart, and Hands | Alisha Cordell" },
    { youtube_id: "NjOa6l4GFJA", title: "Bloom's Taxonomy In 5 Minutes | Simplilearn" },
  ],
  "Head, heart and hand": [
    { youtube_id: "rKKGJjRkvXY", title: "Cognitive, Affective, and Psychomotor domains of learning Head, Heart, and Hands | Alisha Cordell" },
  ],
  "Socrates, Plato and Aristotle": [
    { youtube_id: "WXchccLf1Vo", title: "Plato’s Philosophy of Education | PHILO-notes" },
    { youtube_id: "MVAQVAaBAbc", title: "Aristotle's Philosophy of Education: Key Concepts | PHILO-notes" },
  ],
  "Augustine, Locke, Rousseau and Kant": [
    { youtube_id: "RR7X_8tw15A", title: "The Educational Wisdom of St. Augustine of Hippo | Memoria Press" },
    { youtube_id: "ycS4AUIPtiQ", title: "John Locke: Educating Clearly Thinking Minds | Sprouts" },
    { youtube_id: "6jEd7GtpVlY", title: "Rousseau’s Philosophy of Education | PHILO-notes" },
    { youtube_id: "nsgAsw4XGvU", title: "PHILOSOPHY: Immanuel Kant | The School of Life" },
  ],
  "Dewey, Montessori, Gardner and Noddings": [
    { youtube_id: "KRgNg--JXog", title: "John Dewey’s Philosophy of Education: Key Concepts | PHILO-notes" },
    { youtube_id: "7VrXKzpTfZw", title: "Montessori Education 101: How it Works (5 Key Features) | Helpful Professor Explains!" },
    { youtube_id: "QWDDdIhcKH0", title: "Unlocking Howard Gardner's Multiple Intelligences | Learning the Social Sciences" },
    { youtube_id: "5moQUxiq6tA", title: "Caring in education (Nel Noddings' perspective) | Dr. Yu-Ling Lee" },
  ],
  "Idealism and the education of the mind": [
    { youtube_id: "cFY2zaQ39c0", title: "IDEALISM PHILOSOPHY OF EDUCATION | Jessie Roces Agudo Ed.D" },
  ],
  "Realism, inquiry and faith and reason": [
    { youtube_id: "tDWzUpjvDnM", title: "What is Realism in Education? | PHILO-notes" },
  ],
  "Philosophy and its branches": [
    { youtube_id: "i_oD6Tq8VbQ", title: "Branches of Philosophy | maximilian kikwembe" },
  ],
  "Functions of philosophy and philosophical inquiry": [
    { youtube_id: "3xmHBTCwyH4", title: "Philosophy of Education | EduVibes" },
  ],
  "Speculative, prescriptive and analytic modes": [
    { youtube_id: "Vp7TWFB3rYM", title: "Styles of Philosophy: Speculative, Prescriptive & Analytical Philosophy Explained | Future Scholars Network" },
    { youtube_id: "WreOso33KRs", title: "STYLES OF PHILOSOPHY, SPECULATIVE PHILOSOPHY, Prescriptive PHILOSOPHY, ANALYTICAL PHILOSOPHY | Zone of Education" },
  ],
  "Truth, knowledge and sources of understanding": [
    { youtube_id: "aTPIFNJlwXc", title: "Epistemology: Three types of knowledge, Three theories of Truth | Richard Hammerud" },
  ],
  "Logical connectives and common fallacies": [
    { youtube_id: "tFsruOWUywc", title: "Negation, conjunction, and disjunction | Douglas Weathers" },
    { youtube_id: "vA_lM-2fpW0", title: "Logical Fallacies Explained | Alexander Lyon Communication Coach" },
  ],
  "Learning as process and outcome": [
    { youtube_id: "cgPgaGWs9HQ", title: "What is Learning in Psychology? | PsychoTech™ Dr Subodh Kumar" },
    { youtube_id: "xRHD_yJI_5k", title: "Introduction to Learning Process - How to Improve Learning skills - Learn Psychology in 5 Minutes | Five Minute Learnings" },
  ],
  "Behaviourism and conditioning": [
    { youtube_id: "xvVaTy8mQrg", title: "Behaviorism: Pavlov, Watson, and Skinner | Alana Snow" },
  ],
  "Cognitive learning: Piaget, Bruner and Gagne": [
    { youtube_id: "IhcgYgx7aAA", title: "Piaget's Theory of Cognitive Development | Sprouts" },
    { youtube_id: "rZfAsbhfL_Y", title: "Bruner’s 3 Steps of Learning in a Spiral Curriculum | Sprouts" },
    { youtube_id: "cBdfqugeDgM", title: "Gagne's Nine Events of Instruction with Examples | Dr Chris Tuffnell - Education Consultant" },
  ],
  "Humanistic learning and learner autonomy": [
    { youtube_id: "uMGRWVXyrqg", title: "HUMANISTIC LEARNING THEORY: OVERVIEW | Dr. Andy Johnson" },
    { youtube_id: "UrH2e4POIy0", title: "Humanistic Learning Theory: The Ultimate Learner-First Approach | Growth Engineering" },
  ],
  "Bandura and observational learning": [
    { youtube_id: "tGiVkzqwNdA", title: "Bandura’s Social Learning Theory and Its Uses in the Classroom | PHILO-notes" },
  ],
  "Constructivism and collaborative meaning": [
    { youtube_id: "F4BWpJ85jys", title: "Constructivism in Education | PHILO-notes" },
    { youtube_id: "IMXjika5c-Y", title: "Constructivism Learning Theory Explained! | Lindsay O'Neill, MLIS, EdD" },
  ],
  "How philosophy shapes education": [
    { youtube_id: "bFdbxmkKOb8", title: "Idealism, Realism, Pragmatism, and Existentialism | JOBELATION" },
  ],
  "Biblical foundations of education": [
    { youtube_id: "NiIgMu15HeE", title: "Chapter 1 - Source and Aim of True Education | EllenWhiteAudio - English" },
  ],
  "Character, service and independent thought": [
    { youtube_id: "F-olPT79cgA", title: "Does Seventh-day Adventist Education Make a Difference? | Seventh-day Adventist Church" },
  ],
  "Christian curriculum and educational settings": [
    { youtube_id: "bTM-qZ4djrs", title: "Biblical Integration in Lesson Plans and in Life | The King's Academy, WPB, FL" },
    { youtube_id: "T_gL20A93yc", title: "Education _Chapter 6_Illustrations: The Schools of the Prophet | Eil -Ju (Jimmy Ketraban)" },
  ],
  "Teachers, diligence and discernment": [
    { youtube_id: "7HlN9tWgElk", title: "When Education Becomes Ministry | Teacher Edition Podcast" },
    { youtube_id: "yIqEjnwAQxY", title: "What is Christian Diligence? | Concordia Publishing House" },
    { youtube_id: "teQkvGsGmU0", title: "Discernment: Spiritual Discernment | Straight Truth Podcast" },
  ],
  "Education as whole-person development": [
    { youtube_id: "W_BtTWZ4BG0", title: "Chapter 50 - What Comprises True Education? | Ants Talents - Family & Health Ministries" },
  ],
  "Learning domains and educational aims": [
    { youtube_id: "rKKGJjRkvXY", title: "Cognitive, Affective, and Psychomotor domains of learning Head, Heart, and Hands | Alisha Cordell" },
  ],
  "Formal, informal and non-formal education": [
    { youtube_id: "IhD5uVlGHmM", title: "Types of education : Formal , Non-formal , Informal education | English Mogador" },
  ],
  "Education, training and transferable skills": [
    { youtube_id: "nM-fhgNEk08", title: "The Difference Between Training and Education | Strategic Enhancement Group" },
    { youtube_id: "y74DwMI8ZrE", title: "Learning, Training and Development Defined | GreggU" },
  ],
  "The French alphabet and vowel letters": [
    { youtube_id: "OGkbK9-_BRE", title: "The french alphabet with Learn French With Alexa ! :) | Learn French With Alexa" },
    { youtube_id: "zzGVV5fG6Ec", title: "The French alphabet for beginners | The perfect French with Dylane" },
  ],
  "Recognizing French accents": [
    { youtube_id: "UCHUqDZAOnQ", title: "THE FRENCH ALPHABET ACCENTS | appolonieleontine" },
  ],
  "Oral vowels and contrasting spellings": [
    { youtube_id: "0mC2zRtx8h8", title: "Vowel Sounds in French (Learn French With Alexa) | Learn French With Alexa" },
    { youtube_id: "Ihh8xoLXrrU", title: "The Right Way to Pronounce French Vowel Sounds | Learn French with Lexie" },
  ],
  "Nasal vowels and semi-vowels": [
    { youtube_id: "fhP860SDsgE", title: "Learn French Nasal Vowels The Easy Way | Learn French with Lexie" },
    { youtube_id: "rLjbW6XzKPE", title: "FRENCH PRONUNCIATION : the semi-vowels. Les semi-voyelles [j], [ɥ], [w] | Irwin's French Class" },
  ],
  "Greetings and asking how someone is": [
    { youtube_id: "hd0_GZHHWeE", title: "French Greetings (French Essentials Lesson 1) | Learn French With Alexa" },
  ],
  "Introducing yourself and asking names": [
    { youtube_id: "_4N46dVx9nE", title: "Learn French - How to Introduce Yourself in French | Learn French with FrenchPod101.com" },
    { youtube_id: "WzK4MAcNa9c", title: "Se présenter: How to introduce yourself in French | Rapide French" },
  ],
  "Expressing age with avoir": [
    { youtube_id: "QB8jMm9GHBs", title: "Quel âge as-tu ? / Quel âge avez-vous? - \"How old are you?\" - Coffee Break French To Go Episode 4 | Coffee Break Languages" },
    { youtube_id: "sA82J16mNfU", title: "Avoir (to have) — Present Tense (French verbs conjugated by Learn French With Alexa) | Learn French With Alexa" },
  ],
  "Talking about where someone lives": [
    { youtube_id: "jmviNe9zqzE", title: "Où habites-tu ? / Où habitez-vous ? - \"Where do you live?\" - Coffee Break French To Go Episode 3 | Coffee Break Languages" },
    { youtube_id: "1J6qwVtYN0Q", title: "J'habite à, en, au, aux | French Circles Club" },
  ],
  "Countries and nationality agreement": [
    { youtube_id: "ZD5m9GlCRUg", title: "French Nationalities Masculine And Feminine - 80+ COUNTRIES FrenchLearner | FrenchLearner" },
    { youtube_id: "ie0vc6UzNgk", title: "Beginner: Nationality / Les nationalités | EasyToLearn French" },
  ],
  "Professions and days of the week": [
    { youtube_id: "C3nQDGEXqpw", title: "How To Talk About Your Jobs in French - Les métiers | The perfect French with Dylane" },
    { youtube_id: "zJm7xRdxZV0", title: "Learn the 7 Days of the Week in French | 3 Minute Languages" },
  ],
  "Articles and possessives in everyday French": [
    { youtube_id: "054MD3i3RDE", title: "French Definite Article / How to say THE in French (French Essentials Lesson 7) | Learn French With Alexa" },
    { youtube_id: "mikQZVl13VY", title: "The French Possessive Adjectives - Mon Ma Mes // French Grammar Course // Lesson 10 | The perfect French with Dylane" },
  ],
  "Subject pronouns and common present-tense verbs": [
    { youtube_id: "8LBvMfR7fWc", title: "French Subject Pronouns (French Essentials Lesson 9) | Learn French With Alexa" },
    { youtube_id: "j3gqgpxxtqI", title: "Group 1 Regular French Verbs ending in \"ER\" (Present Tense) | Learn French With Alexa" },
    { youtube_id: "84olv0BM4oY", title: "Être & Avoir (French Essentials Lesson 10) | Learn French With Alexa" },
  ],
  "Oxidation numbers and proton donors": [
    { youtube_id: "iSAwDJTLIKY", title: "How to Find Oxidation Numbers (Rules and Examples) | Wayne Breslyn (Dr. B.)" },
    { youtube_id: "NNXvokAcSuE", title: "Acids and Bases, pH and pOH | Professor Dave Explains" },
  ],
  "Acid strength pH and buffers": [
    { youtube_id: "FOgZgMBbnXM", title: "GCSE Chemistry - Strong Acids & Weak Acids | Cognito" },
    { youtube_id: "jdmHjFp_35I", title: "Acid-Base Equilibria and Buffer Solutions | Professor Dave Explains" },
  ],
  "Atomic number isotopes and ions": [
    { youtube_id: "5PyVoMnRTlQ", title: "Nuclide Symbols: Atomic Number, Mass Number, Ions, and Isotopes | Professor Dave Explains" },
  ],
  "Orbitals and electron capacity": [
    { youtube_id: "Aoi4j8es4gQ", title: "Quantum Numbers, Atomic Orbitals, and Electron Configurations | Professor Dave Explains" },
  ],
  "Ionic and covalent bonding": [
    { youtube_id: "S_k0kr2eZSQ", title: "Introduction to Ionic Bonding and Covalent Bonding | The Organic Chemistry Tutor" },
  ],
  "Gas laws and absolute temperature": [
    { youtube_id: "robEY-idcLU", title: "Kinetic Molecular Theory and the Ideal Gas Laws | Professor Dave Explains" },
    { youtube_id: "W2g2iP83JoI", title: "Gas Law Formulas and Equations - College Chemistry Study Guide | The Organic Chemistry Tutor" },
  ],
  "Dynamic equilibrium and catalysts": [
    { youtube_id: "5rC6f_P_A48", title: "GCSE Chemistry - Reversible Reactions & Dynamic Equilibrium (2027/28 exams) | Cognito" },
    { youtube_id: "bNcTt3l3Q8k", title: "Le Chatelier's Principle | The Organic Chemistry Tutor" },
  ],
  "Heat enthalpy and Gibbs energy": [
    { youtube_id: "bp389WSTplY", title: "Entropy, Enthalpy, & Gibbs Free Energy - Chemistry Spontaneity Formulas | The Organic Chemistry Tutor" },
    { youtube_id: "8N1BxHgsoOw", title: "The Laws of Thermodynamics, Entropy, and Gibbs Free Energy | Professor Dave Explains" },
  ],
  "Electrodes and electrolysis": [
    { youtube_id: "HVV1KNmJWh4", title: "Electrolytic vs Galvanic (Voltaic) Cell | Leah4sci MCAT" },
    { youtube_id: "2VT5rl8P84M", title: "Electrochemistry | Professor Dave Explains" },
  ],
  "From input to instructions": [
    { youtube_id: "xnyFYiK2rSY", title: "How Computers Work: Hardware and Software | CodeAI" },
    { youtube_id: "v97HAhwQMj8", title: "The Fetch Decode Execute Cycle | Too Tall Productions" },
  ],
  "Turning data into information": [
    { youtube_id: "ytkVmSlkPeI", title: "What's the difference between data and information? | Labour Market Information Council" },
  ],
  "Where calculations happen": [
    { youtube_id: "GtVDTp826DE", title: "CPU Architecture Explained | BitLemon" },
  ],
  "Recognising input devices": [
    { youtube_id: "MuJg7u6XM0E", title: "Input and Output Devices Explained | HOWlogy" },
    { youtube_id: "PpYTE90Q5Cc", title: "Input vs. Output Device: Difference Between Input and Output Devices | Tutoring Hour" },
  ],
  "How CPU operations are coordinated": [
    { youtube_id: "Z5JC9Ve1sfI", title: "The Fetch-Execute Cycle: What's Your Computer Actually Doing? | Tom Scott" },
    { youtube_id: "v97HAhwQMj8", title: "The Fetch Decode Execute Cycle | Too Tall Productions" },
  ],
  "Define the problem first": [
    { youtube_id: "UFc-RPbq8kg", title: "Problem-Solving for Developers - A Beginner's Guide | Fireship" },
  ],
  "Plan the solution in steps": [
    { youtube_id: "kM9ASKAni_s", title: "Computer Science Basics: Algorithms | LearnFree" },
    { youtube_id: "DiVVsPouDRs", title: "Algorithm, Pseudo Code and Flow Chart | Understand Tech Here" },
  ],
  "Understand abstraction": [
    { youtube_id: "pOS04sRrVQM", title: "Abstraction in Computing Explained | PyFi" },
    { youtube_id: "bUWCD45qniA", title: "Low-Level vs High-Level Programming Languages | CSRocks" },
  ],
  "Turn the plan into a program": [
    { youtube_id: "6itp1aY9zyc", title: "What is Algorithm , Pseudocode, Program ? With Differences | Dilip kumar Gangwar" },
    { youtube_id: "lhELGQAV4gg", title: "Flow of Program - Flowcharts & Pseudocode | Kunal Kushwaha" },
  ],
  "Choose the translation tool": [
    { youtube_id: "9htarQnWAXg", title: "What is a programming language? Compiler vs Interpreter and Low level vs High level language | Automation Avenue" },
    { youtube_id: "uFIt2GfCsYU", title: "High-Level and Low-Level Programming Languages | MrBrownCS" },
  ],
  "Programming and the Java platform": [
    { youtube_id: "s7UgQ7_1KQY", title: "JDK JRE JVM in Java | Telusko" },
  ],
  "Programming paradigms and structured control": [
    { youtube_id: "snALY16Iis0", title: "Procedural, Object Oriented and Functional Programming Explained | Coding with Tom" },
    { youtube_id: "PdN4CFykDTY", title: "Loops in Java with examples | Amit Thinks" },
  ],
  "Variables, types, constants and identifiers": [
    { youtube_id: "2SDFvqt6mkk", title: "Primitive Data Types (Java Tutorial) | Bill Barnum" },
    { youtube_id: "1C9f4mqDDlY", title: "Identifiers in Java | Neso Academy" },
  ],
  "Expressions, operators and assignment": [
    { youtube_id: "R7Y6HmaacFs", title: "Java Beginner Course - Arithmetic, Operators, and Expressions | That Coding Guy" },
  ],
  "Keyboard input and console output": [
    { youtube_id: "1n-_ZNM5SLc", title: "Scanner Class (Java Tutorial) | Bill Barnum" },
    { youtube_id: "GJaTDGh_duI", title: "Getting input from console with Scanner - Java Tutorial | betacoding" },
  ],
  "Selection and loops": [
    { youtube_id: "yvWnj_HfG6s", title: "If Else Statement In Java Tutorial | Alex Lee" },
    { youtube_id: "PdN4CFykDTY", title: "Loops in Java with examples | Amit Thinks" },
  ],
  "Programming errors and debugging": [
    { youtube_id: "H-r7pezMhMQ", title: "Java Tutorial 3 - Java Programming Errors - Syntax, Runtime and Logic Errors | Ken" },
  ],
  "Arrays and array processing": [
    { youtube_id: "9dr2mHYYoug", title: "Learn Java arrays in 9 minutes! | Bro Code" },
  ],
  "Strings and string processing": [
    { youtube_id: "Ntl3DxhyrQQ", title: "Useful string methods in Java! | Bro Code" },
  ],
  "Methods and pass-by-value": [
    { youtube_id: "cCgOESMQe44", title: "Methods in Java Tutorial | Alex Lee" },
    { youtube_id: "-5NC5_sI-vQ", title: "Java is ALWAYS Pass By Value. Here's Why | Coding with John" },
  ],
  "Classes, objects and encapsulation": [
    { youtube_id: "szZgKyDKL7s", title: "Using Java Classes and Objects | Bill Barnum" },
    { youtube_id: "eboNNUADeIc", title: "Java encapsulation | Bro Code" },
  ],
  "Constructors": [
    { youtube_id: "cOMGgILRP-E", title: "Mastering Constructors in Java | Dev Portal" },
  ],
  "Inheritance": [
    { youtube_id: "Zs342ePFvRI", title: "Java inheritance | Bro Code" },
  ],
  "Runtime polymorphism": [
    { youtube_id: "jhDUxynEQRI", title: "Java Polymorphism Fully Explained In 7 Minutes | Coding with John" },
  ],
  "Searching algorithms": [
    { youtube_id: "sSYQ1H9-Vks", title: "Linear search vs Binary search | Techdose" },
    { youtube_id: "hDn8iOc30Tk", title: "Binary Search Algorithm - Computerphile | Computerphile" },
  ],
  "Sorting algorithms": [
    { youtube_id: "q1QNyD7pq5U", title: "Sorting Algorithms (Bubble, Merge & Insertion) - OCR GCSE (J277) 9-1 Computer Science | Mr Moore Computer Science" },
    { youtube_id: "rbbTd-gkajw", title: "10 Sorting Algorithms Easily Explained | Coding with Lewis" },
  ],
  "A class describes a kind of object": [
    { youtube_id: "8CMHkQjUNIk", title: "Using Classes & Objects (Java Tutorial)* | Bill Barnum" },
    { youtube_id: "m_MQYyJpIjg", title: "Fundamental Concepts of Object Oriented Programming | Computer Science Lessons" },
  ],
  "An object is an individual instance": [
    { youtube_id: "szZgKyDKL7s", title: "Using Java Classes and Objects | Bill Barnum" },
    { youtube_id: "HtH8bjo1Cp4", title: "UML object diagram tutorial: How to build your own with Lucidchart | Lucid Software" },
  ],
  "Keep related data and operations together": [
    { youtube_id: "pTB0EiLXUC8", title: "Object-Oriented Programming, Simplified | Programming with Mosh" },
    { youtube_id: "eboNNUADeIc", title: "Java encapsulation | Bro Code" },
  ],
  "Fields hold state": [
    { youtube_id: "pDy4Y6Nkz3w", title: "[2.2] Fields & Methods | Lauren Himbeault" },
    { youtube_id: "wIiZ-7sgq50", title: "Java Fields (Class Variables & Instance Variables)* | Bill Barnum" },
  ],
  "Methods describe behaviour": [
    { youtube_id: "_oU5B-0q0HA", title: "Instance Methods for Java Classes - Method that belongs to an Object - APPFICIAL | Appficial" },
    { youtube_id: "pDy4Y6Nkz3w", title: "[2.2] Fields & Methods | Lauren Himbeault" },
  ],
  "Propositions and logical connectives": [
    { youtube_id: "AVl3wK2yTEc", title: "Propositional Logic: The Complete Crash Course | TrevTutor" },
  ],
  "Truth tables, tautology, contradiction and contingency": [
    { youtube_id: "CGpgrF415ro", title: "Tautology, Contradiction, and Contingency | THE GATEHUB" },
    { youtube_id: "8qD15X3LwrI", title: "Tautology vs contradiction! (7 examples with truth table) | bprp math basics" },
  ],
  "Equivalences, conditionals and normal forms": [
    { youtube_id: "AVl3wK2yTEc", title: "Propositional Logic: The Complete Crash Course | TrevTutor" },
    { youtube_id: "-51x8nucyT0", title: "Converse, Inverse & Contrapositive Explained | Tambuwal Maths Class" },
    { youtube_id: "2cgHa02s_SA", title: "Conjunctive Normal Form (CNF) and Disjunctive Normal Form (DNF) | TrevTutor" },
  ],
  "Predicates, quantifiers and their negations": [
    { youtube_id: "gyoqX0W-NH4", title: "PREDICATE LOGIC and QUANTIFIER NEGATION - DISCRETE MATHEMATICS | TrevTutor" },
  ],
  "Sets, notation, cardinality and types": [
    { youtube_id: "EVxj74MRyis", title: "Set theory lesson 2 - subset, empty set, finite/infinite set, equal/equivalent set, cardinality. | Eddie (the Magic Monk)" },
    { youtube_id: "E9pAmOJs-i4", title: "Elementary Set Theory in 49 minutes | Dennis Davis" },
  ],
  "Set operations, power sets and products": [
    { youtube_id: "4TlCToZZ5gA", title: "SET OPERATIONS - DISCRETE MATHEMATICS | TrevTutor" },
    { youtube_id: "GpKCXJanswk", title: "Power Sets, Cartesian Products and Cardinality | Jay Cummings" },
  ],
  "Set identities and Venn diagrams": [
    { youtube_id: "NRJQn1AMik8", title: "Set Theory : De Morgan's law: Part 1: Venn Diagram | MathsSmart" },
    { youtube_id: "I7FJfjq4Wuk", title: "Discrete Mathematics - Lecture 4 - Set Identities | Jyrko Correa" },
  ],
  "Relations and relation properties": [
    { youtube_id: "FI6j5QZNVx0", title: "RELATIONS - DISCRETE MATHEMATICS | TrevTutor" },
    { youtube_id: "53_cwIT7jpk", title: "Properties of Relations in Discrete Math (Reflexive, Symmetric, Transitive, and Equivalence) | Intermation" },
  ],
  "Functions, injection, surjection and bijection": [
    { youtube_id: "bZred_Ksz2k", title: "INJECTIVE, SURJECTIVE, and BIJECTIVE FUNCTIONS - DISCRETE MATHEMATICS | TrevTutor" },
  ],
  "Function composition, inverse and inverse-images": [
    { youtube_id: "aQefXelCN5Y", title: "Inverse Functions and Composition of Functions (2.3.3) | SawFin Mathematics" },
    { youtube_id: "rHZWGYX7WT0", title: "Functions (inverses and preimages/inverse images) | Andrew McCrady" },
  ],
  "Proof by contrapositive": [
    { youtube_id: "X-hJ7krLBn0", title: "PROOF by CONTRAPOSITION - DISCRETE MATHEMATICS | TrevTutor" },
  ],
  "Proof by contradiction": [
    { youtube_id: "b-kFWP9a2tw", title: "Proof by Contradiction (1.7.3) | SawFin Mathematics" },
  ],
  "Proof by cases": [
    { youtube_id: "dheuJkuSNyI", title: "Proof by Cases (1.8.1) | SawFin Mathematics" },
    { youtube_id: "QjvQQMaoKyQ", title: "[Discrete Mathematics] Proof by Cases Examples | TrevTutor" },
  ],
  "Sequences: arithmetic, geometric and Fibonacci": [
    { youtube_id: "x2Ul4NtyoHw", title: "Introduction to Sequences (2.4.1) | SawFin Mathematics" },
    { youtube_id: "a_WmrquBEGI", title: "The Fibonacci Sequence: Algebra Explained | FriendlyTheorem" },
  ],
  "Summation notation and arithmetic/geometric series": [
    { youtube_id: "w9zIex42wnY", title: "Summations and Sigma Notation (2.4.3) | SawFin Mathematics" },
    { youtube_id: "Tj89FA-d0f8", title: "Sequences and Series (Arithmetic & Geometric) Quick Review | Mario's Math Tutoring" },
  ],
  "Principle of mathematical induction": [
    { youtube_id: "GdM_iA1Zek4", title: "Intro to Mathematical Induction | Dr. Trefor Bazett" },
  ],
  "Principle of inclusion and exclusion": [
    { youtube_id: "YlKDp03Kg68", title: "The Principle of Inclusion-Exclusion (8.5.1) | SawFin Mathematics" },
  ],
  "Fundamental counting principle and permutations": [
    { youtube_id: "XJnIdRXUi7A", title: "Permutations and Combinations Tutorial | The Organic Chemistry Tutor" },
  ],
  "Combinations, repetition and selections": [
    { youtube_id: "XJnIdRXUi7A", title: "Permutations and Combinations Tutorial | The Organic Chemistry Tutor" },
  ],
  "Binomial theorem and coefficients": [
    { youtube_id: "s19dWIHficY", title: "Binomial Theorem Expansion, Pascal's Triangle, Finding Terms & Coefficients, Combinations, Algebra 2 | The Organic Chemistry Tutor" },
    { youtube_id: "m8TsPMfcasI", title: "The Binomial Theorem (6.4.1) | SawFin Mathematics" },
  ],
  "Probability, experiments and sample spaces": [
    { youtube_id: "SkidyDQuupA", title: "Introduction to Probability, Basic Overview - Sample Space, & Tree Diagrams | The Organic Chemistry Tutor" },
  ],
  "Discrete probability distributions": [
    { youtube_id: "3dxZD_RnGGg", title: "An introduction to the Bernoulli and binomial distributions | Ben Lambert" },
    { youtube_id: "jmqZG6roVqU", title: "An Introduction to the Poisson Distribution | jbstatistics" },
    { youtube_id: "zq9Oz82iHf0", title: "An Introduction to the Geometric Distribution | jbstatistics" },
  ],
  "Conditional probability": [
    { youtube_id: "TJcAJa-90Fk", title: "Conditional probability with two-way tables | Dr Adam T" },
  ],
  "Bayes’ theorem and total probability": [
    { youtube_id: "OByl4RJxnKA", title: "Bayes' Theorem of Probability With Tree Diagrams & Venn Diagrams | The Organic Chemistry Tutor" },
    { youtube_id: "UzEPJEQF4W0", title: "The Law of Total Probability | Steve Brunton" },
  ],
  "Identify a proposition": [
    { youtube_id: "c4bhxylX_jI", title: "Logic 1 - Propositons, Connectives & Truth Tables | Glen Gray" },
  ],
  "AND requires both": [
    { youtube_id: "tFsruOWUywc", title: "Negation, conjunction, and disjunction | Douglas Weathers" },
  ],
  "Inclusive OR allows either or both": [
    { youtube_id: "HCAtbG97msI", title: "Propositional Logic Operations - The Basics | Intermation" },
  ],
  "NOT reverses truth": [
    { youtube_id: "tFsruOWUywc", title: "Negation, conjunction, and disjunction | Douglas Weathers" },
  ],
  "Check every assignment for a tautology": [
    { youtube_id: "8qD15X3LwrI", title: "Tautology vs contradiction! (7 examples with truth table) | bprp math basics" },
    { youtube_id: "CGpgrF415ro", title: "Tautology, Contradiction, and Contingency | THE GATEHUB" },
  ],
  "CIA triad and severity of a live-system breach": [
    { youtube_id: "RUZlNJR_szY", title: "What is the CIA triad and why is it important? | GRC Solutions" },
  ],
  "Authentication, authorization and access control": [
    { youtube_id: "8mJTmya_O_8", title: "Authentication vs Authorization Explained Simply | Drewity" },
    { youtube_id: "QCwsBVjUgUw", title: "Identification, Authentication, and Authorization in Access Control | Full IT Operations Courses" },
  ],
  "Separation of duties (SoD)": [
    { youtube_id: "Jm4teozx2gk", title: "Separation of Duties Explained | Cybersecurity Dojo" },
    { youtube_id: "QcXp-pAxeJQ", title: "Understanding the Principle of Least Privilege and Segregation of Duties | Securiix" },
  ],
  "Fault, error and failure": [
    { youtube_id: "gQXGp0CVOYo", title: "Difference between bug, defect, fault, error, and failure - explained with example | Software Testing Tips and Tricks" },
  ],
  "Complete mediation and rechecking permissions": [
    { youtube_id: "Yw4qGYBTweg", title: "Complete Mediation - Secure Design Principle | CyberPlatter" },
  ],
  "TOCTOU and race conditions": [
    { youtube_id: "dTBItqNcc4o", title: "Time of Check/ Use (TOC/TOU) Attack - Race Condition | Cyber Security Entertainment" },
    { youtube_id: "B1T7aq1R3jU", title: "TOC/TOU Attack: Cybersecurity's Sneaky Race Condition! | PM Expert" },
  ],
  "Least privilege and privilege creep": [
    { youtube_id: "130ioey4isw", title: "Principle of Least Privilege (POLP) Explained Simply | Heimdal®" },
  ],
  "Economy of mechanism: keep security simple": [
    { youtube_id: "LUW8FCTgS2I", title: "Security Design Principles | Codific" },
    { youtube_id: "CLHX9S_p-5Q", title: "8.01 - Design Principles of Security | Darshan University" },
  ],
  "Open design, obscurity and Kerckhoffs": [
    { youtube_id: "xsyXWG5wvrs", title: "Quickie: Kerckhoffs's Principle | Shane Killian" },
    { youtube_id: "A_WaEuJHwVM", title: "Security Through Obscurity - Cyber Security Concepts | Cyber Bunee" },
  ],
  "Threat agent, threat, vulnerability and risk": [
    { youtube_id: "zAo7iVPb2mI", title: "Cybersecurity Risk vs Threat vs Vulnerability | Cybersecurity Dojo" },
    { youtube_id: "aSqnlR1S0x4", title: "Threat vs Vulnerability vs Risk Explained | Shield Spectrum" },
  ],
  "Risk treatments: accept, mitigate, transfer, avoid": [
    { youtube_id: "WtOiHg02HSU", title: "4 Ways to Treat Risk | KirkpatrickPrice" },
  ],
  "Defense in depth and types of control": [
    { youtube_id: "ECoIQUM1-XA", title: "Understanding Defense in Depth in Cybersecurity | Cybersecurity Dojo" },
    { youtube_id: "1-o30HHSH4c", title: "Defense in Depth in Information Security | Prabh Nair" },
  ],
  "SPOF, redundancy and failover models": [
    { youtube_id: "5789-4vh9ds", title: "Redundancy Explained: Removing Single Points of Failure in System Design | Bikki Mahato" },
    { youtube_id: "d-Bfi5qywFo", title: "Active-Active vs Active-Passive Cluster to Achieve High Availability in Scaling Systems | Hussein Nasser" },
  ],
  "Fail-safe defaults: fail open vs fail closed": [
    { youtube_id: "D9ftuzQjqbY", title: "Fail Open, Fail Secure, and Fail Safe | Phil Anderson" },
    { youtube_id: "ITu4dLo3a68", title: "Fail-Open vs Fail-Closed Explained Simply | Techdose Engineering" },
  ],
  "Understanding cybercrime": [
    { youtube_id: "Rhx5lIgXq7Y", title: "What is Cybercrime (in eleven minutes) | John T. Bandler" },
    { youtube_id: "X7kFAy1E8Jw", title: "What is Cybercrime? An Introduction | Eye on Tech" },
  ],
  "Computers as targets, tools and evidence": [
    { youtube_id: "gU7AYmWv7ts", title: "Cybercrime, explained | Group-IB" },
    { youtube_id: "3GDZ4BRMDsY", title: "Why is digital evidence so important? | UNODC - United Nations Office on Drugs and Crime" },
  ],
  "Types of cybercrime": [
    { youtube_id: "38RZdFK7Prg", title: "Types Of Cybercrime In Cyber Security | Simplilearn" },
    { youtube_id: "Hf_eA0GHhHI", title: "What Are the Different Types of Cybercrimes? | Waqas Tech Videos" },
  ],
  "Threats to critical infrastructure": [
    { youtube_id: "DKncCbhbT4Y", title: "Securing Critical Infrastructure: What makes our critical infrastructure vulnerable? | mitrecorp (The MITRE Corporation)" },
    { youtube_id: "n6kZ-_yTjEk", title: "Cyber Security for Critical Infrastructure | Texas Public Policy Foundation" },
  ],
  "Perpetrators, motivation and social engineering": [
    { youtube_id: "G-Hj9H4_cas", title: "Threat Actors & Social Engineering for Security+ SY0-701: Who Attacks You and How | Skillthropic - Cybersecurity Study Guides" },
    { youtube_id: "hHMoTAxOlb0", title: "Social Engineering Explained: How Hackers Exploit the Human Layer | Joshua Moses Cybertrace Foundation" },
  ],
  "Entrepreneurship and value creation": [
    { youtube_id: "u-CXH19u-hE", title: "LECTURE 1-ENT 211 (Entrepreneurship and Innovation) | EngrYKO" },
  ],
  "Entrepreneurship and intrapreneurship": [
    { youtube_id: "kCtwpisyIe4", title: "Intrapreneurship vs Entrepreneurship — What's the Difference? (IB Business Management) | Nail IB" },
    { youtube_id: "YxqAXTwGrPs", title: "Differences between Entrepreneur and Intrapreneur. | Academic Gain Tutorials" },
  ],
  "Theories of entrepreneurship": [
    { youtube_id: "WCL0Vsc-9uM", title: "LECTURE 2- ENT211: Theories, Rationale and Relevance of Entrepreneurship | EngrYKO" },
  ],
  "Why entrepreneurship matters": [
    { youtube_id: "WCL0Vsc-9uM", title: "LECTURE 2- ENT211: Theories, Rationale and Relevance of Entrepreneurship | EngrYKO" },
    { youtube_id: "u-CXH19u-hE", title: "LECTURE 1-ENT 211 (Entrepreneurship and Innovation) | EngrYKO" },
  ],
  "Characteristics of entrepreneurs": [
    { youtube_id: "bWRl7nkYp8A", title: "LECTURE 3: ENT211: Characteristics of Entrepreneurs | EngrYKO" },
  ],
  "Entrepreneurial thinking": [
    { youtube_id: "QB8J9nCIY9o", title: "LECTURE 4: ENT211: Entrepreneurial Thinking | EngrYKO" },
  ],
  "Innovation and change": [
    { youtube_id: "vZywqaewsPA", title: "LECTURE 8: ENT211: Innovation- Concept and dimensions | EngrYKO" },
  ],
  "Business plans and market analysis": [
    { youtube_id: "WCrEuOwTHN0", title: "Lecture 7 -ENT211: Basics of Feasibility Reports and Business Plans | EngrYKO" },
  ],
  "Ownership and business registration": [
    { youtube_id: "zoJR--708A4", title: "Lecture 5- ENT211: Forms of Business Ownership | EngrYKO" },
    { youtube_id: "bxbTIL_qKsc", title: "LECTURE 6- ENT211: Business Registration, Forming Alliances and Joint Ventures | EngrYKO" },
  ],
  "Partnerships and networking": [
    { youtube_id: "bxbTIL_qKsc", title: "LECTURE 6- ENT211: Business Registration, Forming Alliances and Joint Ventures | EngrYKO" },
  ],
  "Technology and contemporary issues": [
    { youtube_id: "p-GkdVsXUD4", title: "LECTURE 9: ENT211: Contemporary Entrepreneurship Skills | EngrYKO" },
  ],
  "Entrepreneurship in Nigeria": [
    { youtube_id: "gILXy3RViN0", title: "Lecture 10-ENT211: Entrepreneurship in Nigeria | EngrYKO" },
  ],
  "E-commerce foundations": [
    { youtube_id: "rs1H8crTW2c", title: "Lecture 11-ENT211: Basic Principles of e-Commerce | EngrYKO" },
    { youtube_id: "JgOWV-8C4Xs", title: "Types of E-Commerce Explained | The Learning Studio" },
  ],
  "Reduce a language barrier": [
    { youtube_id: "PCNYm5y_E_4", title: "Barriers to Communication: Semantic Barrier | Son of Soil" },
    { youtube_id: "ks4VL0VNekI", title: "The Language Barrier: Thaouyen Emily Pham | TEDx Talks" },
  ],
  "Use feedback to check meaning": [
    { youtube_id: "srY77hwWn_E", title: "What is Feedback in Communication? | Alexander Lyon Communication Coach" },
  ],
  "Identify the actual barrier": [
    { youtube_id: "granKcrDma8", title: "Barriers To Communication (Easiest Explanation) | Social Science Explainer" },
    { youtube_id: "8hnf6x_dNWM", title: "Barriers to Communication | Mahi Silawat" },
  ],
  "Listen attentively": [
    { youtube_id: "PbKfe583xrs", title: "What is Active Listening? (Easy Explanation) | Helpful Professor Explains!" },
    { youtube_id: "Ra6L83XwLko", title: "Active Listening Skills | Alexander Lyon Communication Coach" },
  ],
  "Interpret non-verbal cues in context": [
    { youtube_id: "5CXCG3Rxwqs", title: "Non-Verbal Communication - an introduction to NVC and body language | Kim Tasso" },
    { youtube_id: "mZ_N5dQuijE", title: "Types of Nonverbal Communication- Kinesics, Haptics, Proxemics, Chronemics, Paralinguistic,... | Dr. SALONI NANDAN" },
  ],
  "Recognise expected behaviour": [
    { youtube_id: "bxSolK-vVl4", title: "What are Social Norms? (Folkways, Mores, Taboos) | The Online Sociologist" },
  ],
  "Identify what is valued": [
    { youtube_id: "SEKRnjBQOT8", title: "What are Values & Norms?: Introduction to Sociology | Sociology Vibes" },
    { youtube_id: "BwyUOCarhEU", title: "Culture: Values, Beliefs, and Social Norms | The Sociology Professor" },
  ],
  "Connect ideals with conduct": [
    { youtube_id: "OoBOXOLMmrg", title: "1 Culture Norms and Values | Kant do Philosophy?" },
    { youtube_id: "SEKRnjBQOT8", title: "What are Values & Norms?: Introduction to Sociology | Sociology Vibes" },
  ],
  "Notice informal social control": [
    { youtube_id: "5PVkkKMAJN0", title: "Formal vs Informal Social Control (Easy Explanation) | Helpful Professor Explains!" },
    { youtube_id: "psi7PxpMYUE", title: "What is Social Control?: Introduction to Sociology | Sociology Vibes" },
  ],
  "Understand coordination through norms": [
    { youtube_id: "TSeHya6zIrc", title: "NORMS and SOCIAL CONTROL - Sociology | Prof . M.THANGA DARWIN" },
    { youtube_id: "bxSolK-vVl4", title: "What are Social Norms? (Folkways, Mores, Taboos) | The Online Sociologist" },
  ],
  "Begin with reasoned inquiry": [
    { youtube_id: "lkSmLjWdSHM", title: "Intro to Philosophy & its Main Branches | Donna Quesada Schollhammer" },
    { youtube_id: "_tCl66AbkqI", title: "Philosophy for beginners | Oxford Lifelong Learning, University of Oxford" },
  ],
  "Ask about existence": [
    { youtube_id: "SVSu6efc_Xo", title: "Metaphysics in Philosophy Explained - Introduction to Metaphysics, What is it? | Thinking Deeply with Ben" },
    { youtube_id: "f5BAokhgdZo", title: "Metaphysics - Definition, Examples, Pros, Cons (3 Minute Explainer) | Helpful Professor Explains!" },
  ],
  "Ask what justifies knowledge": [
    { youtube_id: "Dm8dxBscFIE", title: "What is Epistemology? (Philosophical Definitions) | Carneades.org" },
    { youtube_id: "J1Fn_dpiCCM", title: "Intro to Epistemology : The Nature of Knowledge | PhilHelper" },
  ],
  "Examine moral reasons": [
    { youtube_id: "h_sufC5nY18", title: "Moral Reasoning: Ethics Defined | McCombs School of Business" },
    { youtube_id: "zvLRq5e67jQ", title: "Philosophy of Ethics and Morality - Introduction to Ethics (Moral Philosophy) - What is Ethics? | Thinking Deeply with Ben" },
  ],
  "Check whether the conclusion follows": [
    { youtube_id: "y7Sn9d-PBG8", title: "Soundness and validity ⟨03,01⟩ | Logic with Bo" },
    { youtube_id: "R2HxOwGwDE8", title: "Lessons in Logic 4: Validity, Soundness, Strength, Cogency, and Their Opposites | TeacherOfPhilosophy" },
  ],
  "Count using two digits": [
    { youtube_id: "sXxwr66Y79Y", title: "The binary number system | Khan Academy Computing" },
    { youtube_id: "r1b8XAFuwmQ", title: "How To Count in Binary | CHM Tech" },
  ],
  "Apply a Boolean rule": [
    { youtube_id: "YjQSDgCDcYU", title: "Logic Gates, Boolean Logic & Truth Tables Explained | Webronaq" },
  ],
  "Number systems and positional values": [
    { youtube_id: "7FQiRcLjgO0", title: "Number System Conversion: Binary, Octal, Hex | Kwickprep" },
  ],
  "Digital codes: BCD and Excess-3": [
    { youtube_id: "0rLiYpy2CqQ", title: "Binary Coded Decimal (BCD) Code | Neso Academy" },
  ],
  "Logic gates and truth tables": [
    { youtube_id: "YjQSDgCDcYU", title: "Logic Gates, Boolean Logic & Truth Tables Explained | Webronaq" },
  ],
  "Boolean algebra and simplification": [
    { youtube_id: "kh1jlQD252Y", title: "Truth Table to Boolean Expression | Steven Miller" },
  ],
  "Karnaugh maps and combinational adders": [
    { youtube_id: "u2ExFST7K-k", title: "Karnaugh Map Simplification Rules | CSPictorial" },
    { youtube_id: "TWlYPHF1HKM", title: "Full Adder Explained: Truth Table, K-Map & Logic Circuit Design | Smart Learn" },
  ],
  "Integrated-circuit logic families": [
    { youtube_id: "n00XBZ5fpEU", title: "Noise Margin and Fan-out of Logic Gate Explained | ALL ABOUT ELECTRONICS" },
    { youtube_id: "K4ZFa05qEHM", title: "Digital Logic Families Explained | Abhijit Pethe" },
  ],
  "Flip-flops, counters and shift registers": [
    { youtube_id: "S28QFe7EdNI", title: "How Flip-Flops Work - DC to Daylight | element14 presents" },
    { youtube_id: "fyagSrWSWbc", title: "Asynchronous Counters (Ripple Counters) Explained | ALL ABOUT ELECTRONICS" },
    { youtube_id: "bAQfPQqKCHs", title: "Introduction to Registers | ALL ABOUT ELECTRONICS" },
  ],
  "Purpose and architecture of SS7": [
    { youtube_id: "pg47dDUL1T0", title: "SS7 Network Architecture by TELCOMA Global | TELCOMA Global" },
    { youtube_id: "ccy3eUG03yA", title: "SS7 Tutorial | TechLair" },
  ],
  "MTP, SCCP and TCAP": [
    { youtube_id: "BP2gMEkE0wc", title: "Signaling System 7 (SS7): MTP, TCAP, ISUP, SCCP, and Network Elements | Typhon’s Workshop" },
  ],
  "ISUP call setup and release": [
    { youtube_id: "2Me9UXEvWCE", title: "ISDN User Part (ISUP) Protocol Explained - ISUP Call Flows - SS7 - User Parts in SS7 - Signaling | Tech-Talk-with-Naseer Abbas" },
    { youtube_id: "eXCXQ2zFCzQ", title: "ISUP call flow | TechLair" },
  ],
  "Mobile services and intelligent networks": [
    { youtube_id: "6JWcsdD7SZA", title: "Mobile Networks - Location Registers | Info-Prof" },
    { youtube_id: "aBHWJPbYwNQ", title: "Intelligent Network (IN) | TELCOMA Global" },
  ],
  "SS7 security and transport over IP": [
    { youtube_id: "SWkzVX3f3Mc", title: "SS7 Explained: History, Trust Model & Why Telecom Security Still Fails | hacklearn" },
    { youtube_id: "3Zu3EZgJFIo", title: "SIGTRAN: Technical Overview and Main Applications for SS7 over IP | TelcoBridges" },
  ],
  "Store the program in memory": [
    { youtube_id: "0DRMrOorfmE", title: "The Von Neumann architecture | mipalgu" },
  ],
  "Design for the intended workload": [
    { youtube_id: "fyydTNj2QtA", title: "CSE567-13-04A: Types of Workloads for Computer System Performance Evaluation | Raj Jain" },
  ],
  "Balance performance with cost": [
    { youtube_id: "FFJu2LzOiK0", title: "Computer Architecture Performance: Part 1: Metrics, Iron Law, Averages | Gedare Bloom" },
  ],
  "Know the processor's vocabulary": [
    { youtube_id: "DJgZi0Bdp_g", title: "Introduction to Instruction Set Architectures (ISAs) | Matthew Watkins" },
    { youtube_id: "HHMiywo1MSg", title: "What is an Instruction Set Architecture? | David Kopec" },
  ],
  "Hold information for computation": [
    { youtube_id: "0DRMrOorfmE", title: "The Von Neumann architecture | mipalgu" },
    { youtube_id: "LO4ige_j1Ig", title: "Special-Purpose Registers (PC, ACC, MAR and MDR) | MrBrownCS" },
  ],
  "Meaning of limits and indeterminate 0/0": [
    { youtube_id: "hgowL1H3emk", title: "Evaluating Limits by Factoring | The Pi Man" },
    { youtube_id: "ys0Sk0T65T8", title: "Calculus Limits: Factoring to Solve 0/0 Indeterminate Forms | CodeLucky" },
  ],
  "Radical limits by conjugate rationalization": [
    { youtube_id: "hITsBYvgjQs", title: "Evaluating limits by Conjugate Method - Limits and Radicals - Calculus | Calculus" },
    { youtube_id: "6Hf0zIDJby4", title: "How to Solve 0/0 Limits with the Conjugate Trick | Bao Le Math" },
  ],
  "Limits at infinity of rational functions": [
    { youtube_id: "zdojAcdFjOc", title: "Limits at Infinity of Rational Functions | The Organic Chemistry Tutor" },
    { youtube_id: "FeCcuQoufoM", title: "Determine Limits at Infinity of Rational Functions Using Highest Degree Terms | Mathispower4u" },
  ],
  "Logarithm laws and implicit exponential equations": [
    { youtube_id: "q2mNTVo97zg", title: "If x^y=e^(x-y) then prove that dy/dx = log(x) / (1 + log x)^2 | MathOdyssey" },
    { youtube_id: "PpKAZUEl9yk", title: "Calculus - Integration - Show that If x^y = e^(x-y) then dy/dx = (log x)/ (log(xe))^2 | Jatheen Math Channel" },
  ],
  "Quotient rule and full derivative proof": [
    { youtube_id: "qFFU7GClepM", title: "Natural Logarithms and the Quotient Rule | MathTV" },
    { youtube_id: "q2mNTVo97zg", title: "If x^y=e^(x-y) then prove that dy/dx = log(x) / (1 + log x)^2 | MathOdyssey" },
  ],
  "Maclaurin series of ln(1+x)": [
    { youtube_id: "u1GvZjd1JsQ", title: "Taylor series for ln(1+x), Single Variable Calculus | Dr. Bevin Maultsby" },
  ],
  "Measurement and Dimensional Analysis": [
    { youtube_id: "eQHbWwrUvL8", title: "SI Units and Dimensional Analysis – Complete Physics Tutorial | A-Z SCIENCE" },
    { youtube_id: "iXfCIDmulwo", title: "Dimensioning of Physical Quantities | Excellence Academy" },
  ],
  "Vector work and projectile time": [
    { youtube_id: "2hmDGO1VF_8", title: "Work as the Dot Product | Flipping Physics" },
    { youtube_id: "2VCIwysVspQ", title: "Projectile Motion: Time Of Flight | The Why of Psi" },
  ],
  "Equations of Motion in Kinematics": [
    { youtube_id: "75t4HELzQ7I", title: "Kinematics: Constant Acceleration | Physics Almanac" },
    { youtube_id: "iKp49caEL8U", title: "The Fab Five Kinematic Equations | Rory Korzan" },
  ],
  "Dimensions and viscous flow": [
    { youtube_id: "xrXMki9FSSI", title: "Viscosity and Poiseuille's law - Physics | Brief Physics" },
    { youtube_id: "sk9BUMBK6hU", title: "Dimensional Analysis in Detail | Physics Tutoring Hub" },
  ],
  "Dynamics and Motion Under Gravity": [
    { youtube_id: "BVgemK1Y2wA", title: "Free Fall Physics Problems - Acceleration Due To Gravity | The Organic Chemistry Tutor" },
    { youtube_id: "uVHDCJoyQdo", title: "How to use Equations of Motion in 2D - projectiles & kinematics | MathMathsMathematics" },
  ],
  "Dynamics: Collisions, Connected Bodies, and Friction": [
    { youtube_id: "C1XuwHLacao", title: "Inelastic Collision Physics Problems In One Dimension - Conservation of Momentum | The Organic Chemistry Tutor" },
    { youtube_id: "lXSx6A7mc4k", title: "How to Solve a Pulley Problem with Friction | Jesse Mason" },
  ],
  "Neutral means balanced charge": [
    { youtube_id: "SGZnGV2F8gc", title: "8.1Electric Charge and Force | RHSphysicsLee" },
    { youtube_id: "lU8qZ0UyZUk", title: "Electric charge and electric force | Khan Academy" },
  ],
  "Use the inverse-square factor": [
    { youtube_id: "MnJFMPEU49I", title: "Coulomb's law | GetAClass - Physics" },
    { youtube_id: "SoaYSFqXMIg", title: "Coulomb’s Law & Torsion Balance: Why Electrostatic Force Goes as 1/r² | VirtualLab3D" },
  ],
  "Separate force from field strength": [
    { youtube_id: "D2Lh7Dlqn1o", title: "Electric fields (part 1): AP Physics | Khan Academy" },
    { youtube_id: "mBrOrhdEpTg", title: "Electrostatics: Electric Field Strength | Ramta Solutions" },
  ],
  "Calculate capacitance": [
    { youtube_id: "AVlA2G-utgA", title: "How to calculate capacitance of a capacitor? - Physics | Brief Physics" },
    { youtube_id: "TtFtJBZhETc", title: "Capacitors & Capacitance Explained: Charge, Voltage & Geometry | DrOfEng" },
  ],
  "Understand the volt": [
    { youtube_id: "mFEyGiizEbw", title: "Potential Difference - What is voltage? | Science Sauce" },
    { youtube_id: "HmeT-N8TPuY", title: "What is Voltage?: Explained Using BASIC Physics | INTEGRAL PHYSICS" },
  ],
  "Upthrust and apparent weight": [
    { youtube_id: "ZUBYlTczBlU", title: "Archimedes' Principle and Upthrust | lscphysics" },
    { youtube_id: "nBeFlMcSDGw", title: "Archimedes principle : explaining apparent weight loss of objects | suren SIR VIDEOS" },
  ],
  "Divide responsibilities into modules": [
    { youtube_id: "cRtqkKoQNls", title: "Modularity In System Design | Destination Engineer (Formally Destination FAANG)" },
    { youtube_id: "WmOTB2x9k1E", title: "Cohesion and Coupling Explained - High Cohesion and Low Coupling | Learn with Manoj" },
  ],
  "Separate concerns": [
    { youtube_id: "ZfdeN_62TsM", title: "The Separation of Concerns Principle - Software Architecture | The Software Mentor" },
    { youtube_id: "Fv9_udQJTzM", title: "Software Engineering Separation Of Concerns For Beginners | Santamaria Code" },
  ],
  "Software architecture and design": [
    { youtube_id: "k3hKLd7vYZ8", title: "Intro to Software Architecture | Faraday Academy" },
  ],
  "Object-oriented design and reusable patterns": [
    { youtube_id: "aiSAO2AXa9g", title: "Object Oriented Design Patterns Explained | A Dev' Story" },
    { youtube_id: "9hpGdrwRUTQ", title: "Introduction to Design Patterns Overview | Last Minute Lecture" },
  ],
  "SDLC models: how to choose a process": [
    { youtube_id: "glwadLsKjhQ", title: "Software Development Models (Waterfall, Agile Scrum, Agile Kanban) | Our Kaleidoscope Journey" },
  ],
  "Waterfall: sequential development for stable requirements": [
    { youtube_id: "yryJ-6Ck4Xk", title: "Waterfall Model in Software Engineering | Computernetic Zone" },
    { youtube_id: "BtWnTx6hIP0", title: "Waterfall Model Simplified: Phases, Advantages, and Drawbacks | DevOps - Free Tutorials" },
  ],
  "Spiral: risk-driven iterative planning": [
    { youtube_id: "VcanEac3xeg", title: "What is the spiral model in software development? | QA Unlocked" },
  ],
  "Agile: short feedback cycles and changing priorities": [
    { youtube_id: "9zxbDiJohco", title: "Agile Explained in 6 minutes | Connected Cookie" },
    { youtube_id: "Ym22kSGZHdQ", title: "Scrum Explained in 3 Minutes | Coursera" },
  ],
  "Iterative: improve a working version repeatedly": [
    { youtube_id: "pzRhnB27-bc", title: "Incremental Vs Iterative Project Approaches | Techcanvass" },
    { youtube_id: "2KpDK5acf8o", title: "Incremental vs Iterative Models: Which One Fits Your Project? | PM Aspirant" },
  ],
  "Incremental: ship useful modules in slices": [
    { youtube_id: "2KpDK5acf8o", title: "Incremental vs Iterative Models: Which One Fits Your Project? | PM Aspirant" },
    { youtube_id: "pzRhnB27-bc", title: "Incremental Vs Iterative Project Approaches | Techcanvass" },
  ],
  "Prototyping: clarify unclear requirements": [
    { youtube_id: "8xWv9H2d6Oo", title: "Software Testing Tutorial | Fun Doo Testers" },
  ],
  "Compare models and justify project choices": [
    { youtube_id: "glwadLsKjhQ", title: "Software Development Models (Waterfall, Agile Scrum, Agile Kanban) | Our Kaleidoscope Journey" },
  ],
  "Verify against requirements": [
    { youtube_id: "-DrqpERX4Vs", title: "What is Verification and Validation in Software Testing? | Rai Gurukul" },
  ],
  "Document decisions and behaviour": [
    { youtube_id: "Ewz9mTlgTd0", title: "What Is Software Documentation: Types, Importance, & Best Practices | ProProfs" },
  ],
  "Requirements elicitation": [
    { youtube_id: "f178jueVyzY", title: "Fact Finding Techniques | Tech Simplified" },
  ],
  "Requirements specification and management": [
    { youtube_id: "5T9kbviwxcc", title: "What is a Software Requirements Specification (SRS)? With an Example | Modern Requirements" },
    { youtube_id: "39LatZ6TxkQ", title: "Software Engineering: Requirement Specification. What a requirement specification is, why it matters | Charles Ed -- Math Computer Science Programming" },
  ],
  "System models and UML": [
    { youtube_id: "6XrL5jXmTwM", title: "UML class diagrams | Lucid Software" },
    { youtube_id: "4emxjxonNRI", title: "UML use case diagrams: Everything you need to know | Lucid Software" },
  ],
  "Develop systematically": [
    { youtube_id: "i-QyW8D3ei0", title: "Software Development Lifecycle in 9 minutes! | Software Automation" },
  ],
  "Software engineering and software quality": [
    { youtube_id: "TWX2w1pUKQg", title: "Software Quality Attributes Explained for Beginners | Topictrick" },
  ],
  "Software process models": [
    { youtube_id: "glwadLsKjhQ", title: "Software Development Models (Waterfall, Agile Scrum, Agile Kanban) | Our Kaleidoscope Journey" },
  ],
  "Agile, Scrum, XP and Kanban": [
    { youtube_id: "2Q2xe7N-gmU", title: "Agile Frameworks Explained: Scrum, Kanban, XP & Lean | Wise Flame" },
  ],
  "Review: requirements and process choices": [
    { youtube_id: "zCX-N1H8Vps", title: "Functional and Nonfunctional Requirements - Georgia Tech - Software Development Process | Udacity" },
    { youtube_id: "glwadLsKjhQ", title: "Software Development Models (Waterfall, Agile Scrum, Agile Kanban) | Our Kaleidoscope Journey" },
  ],
  "Implementation, reuse, Git and CI": [
    { youtube_id: "eu1KW274sX8", title: "What is Version Control? Explained In 4 Mins! | upGrad Knowledgehut" },
    { youtube_id: "MY9BE6kViow", title: "Continuous Integration and Continuous Deployment in GitHub | Kevin Feasel" },
    { youtube_id: "xzw2QwextY4", title: "Software Reuse | H. Keith Edwards" },
  ],
  "Testing, verification and validation": [
    { youtube_id: "-DrqpERX4Vs", title: "What is Verification and Validation in Software Testing? | Rai Gurukul" },
    { youtube_id: "Nioj1TjaRKk", title: "Levels of Software Testing | TestingDocs" },
  ],
  "Technical debt and project management": [
    { youtube_id: "qGcm6GVyDNw", title: "What is technical debt? Definition, Overview, and Best Practices | ProductPlan" },
    { youtube_id: "fJZQ7gPe-gk", title: "The SDLC, Project Management Methodologies & Frameworks | Austratech" },
  ],
  "Software evolution and maintenance": [
    { youtube_id: "_8aNZZaaoSQ", title: "Types of Software Maintenance (Corrective, Adaptive, Perfective, and Preventive) | Our Kaleidoscope Journey" },
    { youtube_id: "hQrrKITDjQM", title: "Understanding Software Maintenance and Evolution in ISO 12207 | TNV Akademi" },
  ],
  // Added 29 December 2026: title, channel, description and permission to embed checked on each video's own page.
  "Anatomical position, planes and terms": [
    { youtube_id: "t6-ueqFK1IE", title: "Anatomical Position and Directional Terms [Anatomy MADE EASY] | Simplico" },
    { youtube_id: "0EjklfLrEW8", title: "Body Planes and Sections: Frontal, Sagittal, Oblique, Transverse | Anatomy and Physiology | RegisteredNurseRN" },
  ],
  "Bones, joints and muscles": [
    { youtube_id: "1J3wtOP3WpI", title: "A&P1 Lecture 8 - Joints (Articulations) | Fibrous, Cartilaginous, & Synovial (With Bones!) | Organized Biology" },
    { youtube_id: "lxCoCAcPmZM", title: "Skeletal muscle anatomy introduction | Sam Webster" },
  ],
  "Pectoral region and axilla": [
    { youtube_id: "MorKbtoXGmk", title: "Anatomy of the axilla | Osmosis from Elsevier" },
    { youtube_id: "XAJloclkR2c", title: "Anatomy of Thorax - Anatomy of Pectoral Region - Anatomy of Upper Limbs - Brachial Plexus | Medicosis Perfectionalis" },
  ],
  "The brachial plexus": [
    { youtube_id: "UlDFSlRBeCE", title: "Neurology | Brachial Plexus | Ninja Nerd" },
  ],
  "Shoulder joint, rotator cuff and arm": [
    { youtube_id: "YKXpZhabuck", title: "Anatomy of the Shoulder Joint | Bones, Ligaments, and Muscles | Siebert Science" },
    { youtube_id: "0WqmMvXWtdc", title: "Shoulder & Arm Muscles - NEVER FORGET Origins & Insertions Again! | Siebert Science" },
  ],
  "Cubital fossa, veins and lymph of the upper limb": [
    { youtube_id: "mdnTFA2588Q", title: "Cubital Fossa | 3D Anatomy Tutorial | AnatomyZone" },
    { youtube_id: "0bBHUcGK7P0", title: "Upper Limb Veins - 3D Anatomy Tutorial | AnatomyZone" },
  ],
  "Forearm compartments": [
    { youtube_id: "PngJNAwM1Cs", title: "Muscles of the Forearm | Anatomy Hero" },
  ],
  "The hand: carpus, muscles and nerves": [
    { youtube_id: "PVXEamQJ7KI", title: "Hand & wrist bones & muscles of the hand | Sam Webster" },
  ],
  "Hip bone, femoral triangle and adductor canal": [
    { youtube_id: "87lVKkoY6WQ", title: "Topography of the Thigh and Leg (Femoral Triangle, Adductor Canal, Popliteal Fossa) | Taim Talks Med" },
    { youtube_id: "8yZBBpOx-mU", title: "Boundaries of the adductor canal - Quick Anatomy | Kenhub | Kenhub - Learn Human Anatomy" },
  ],
  "Gluteal region, posterior thigh and popliteal fossa": [
    { youtube_id: "AONCbD55Ml0", title: "Popliteal fossa Anatomy Animation : Boundaries, Contents and Relations / USMLE Step 1 | Dr.G Bhanu Prakash Animated Medical Videos" },
  ],
  "Compartments of the leg": [
    { youtube_id: "Y1-aRhno1is", title: "Compartments of the Lower Leg | Anatomy Plus" },
    { youtube_id: "oA59-qoI5xg", title: "Muscles of the anterior compartment of the leg - Quick Anatomy | Kenhub | Kenhub - Learn Human Anatomy" },
  ],
  "The foot and its arches": [
    { youtube_id: "BQtEWJuch3I", title: "Arches of the foot | Sam Webster" },
  ],
  "Vessels, veins and walking": [
    { youtube_id: "1u6d1CX7o9c", title: "Gait Cycle & Gait Analysis | Physiotutors" },
  ],
  "Gametogenesis": [
    { youtube_id: "6WOrF6gXEzo", title: "Oogenesis, Folliculogenesis, and Spermatogenesis | Dr Matt & Dr Mike" },
  ],
  "Ovarian and uterine cycles": [
    { youtube_id: "IHPkc7h8ALQ", title: "Ovarian and Uterine Cycle (Menstrual Cycle) | Anatomy Hero" },
  ],
  "Fertilisation": [
    { youtube_id: "H5hqwZRnBBw", title: "Reproductive System | Fertilization | Ninja Nerd" },
  ],
  "Cleavage and implantation": [
    { youtube_id: "g7FExgKr-x4", title: "Embryology: from Fertilization to Gastrulation, Animation | Alila Medical Media" },
  ],
  "Assisted reproduction": [
    { youtube_id: "4gFs1hLHzwo", title: "Assisted Reproductive Technologies | Mount Sinai Fertility Toronto" },
  ],
  "Bilaminar disc and gastrulation": [
    { youtube_id: "7SK-WPnF1Dc", title: "Embryology | Gastrulation | Ninja Nerd" },
  ],
  "Neurulation and neural crest": [
    { youtube_id: "F_ayXLtcK4k", title: "Embryology of Nervous System - Neurulation - Neural Tube & Neural Crest - Embryonic Disc Folding | Medicosis Perfectionalis" },
  ],
  "Folding of the embryo": [
    { youtube_id: "4bVigQvmUdg", title: "Folding of embryo | General embryology | DR SUMIT GUPTA" },
  ],
  "Fetal membranes and placenta": [
    { youtube_id: "R81ahD_lbtI", title: "Embryology | Development of the Placenta | Ninja Nerd" },
    { youtube_id: "czjfWCaa4Fw", title: "Extraembryonic Membranes | Andrey K" },
  ],
  "Limb development": [
    { youtube_id: "eCY-KE3xxHA", title: "Limb Development and Muscle Migration – Embryology | Lecturio | Lecturio Medical" },
  ],
  "Teratology and congenital malformations": [
    { youtube_id: "WIftp9HEme8", title: "Teratology | Causes of Malformations | Mode of actions of Teratogens #Anatomy #mbbs #education | Human Anatomy Lessons" },
  ],
  "Fetal growth and prenatal diagnosis": [
    { youtube_id: "2LmB9tleVfY", title: "Birth Defects and Prenatal Diagnosis | Birth Defects | Embryology Anatomy Student Lecture | sqadia.com" },
  ],
  "Heart and blood vessels": [
    { youtube_id: "a4erhGAqTU4", title: "Development of the Heart | The Heart Tube | Part 1/3 | Cardiac Looping | Cardiovascular Embryology | Byte Size Med" },
  ],
  "Respiratory and digestive systems": [
    { youtube_id: "_nvdIKdPB3o", title: "Development of the Respiratory System | Stages of Lung Development | Embryology | Byte Size Med" },
    { youtube_id: "4it-uI9e_I8", title: "Gastrointestinal | Development & Embryology of the GI Tract: Part 1 | Ninja Nerd" },
  ],
  "Urinary and genital systems": [
    { youtube_id: "wiRes2-in0E", title: "Embryology | Development of the Urinary System | Ninja Nerd" },
    { youtube_id: "eKuO_526YCc", title: "Embryology | Development of Reproductive System | Ninja Nerd" },
  ],
  "Skin, glands and lymphoid organs": [
    { youtube_id: "Quo_AntXdw8", title: "Development of the skin | William Stewart" },
  ],
  "Structure of amino acids": [
    { youtube_id: "KbJAqwypP7c", title: "Amino Acids - What is their structure? - Biochemistry Series | Medicosis Perfectionalis" },
  ],
  "Classifying amino acids by side chain": [
    { youtube_id: "9I-lvdQGLA4", title: "Amino Acids (Part 2) | Classification | Biochemistry MCAT | Medicosis Perfectionalis" },
  ],
  "Essential amino acids, ionisation and isoelectric point": [
    { youtube_id: "42llTiRn-b8", title: "Isoelectric point and zwitterions | Chemical processes | MCAT | Khan Academy | khanacademymedicine" },
  ],
  "Peptide bonds and primary structure": [
    { youtube_id: "KW8Uo8jsiGY", title: "Primary Structure of Proteins | Andrey K" },
  ],
  "Secondary, tertiary and quaternary structure": [
    { youtube_id: "Bsk9hvXDJp8", title: "Protein Structure - Primary, Secondary, Tertiary, & Quarternary - Biology | The Organic Chemistry Tutor" },
  ],
  "Functions of proteins": [
    { youtube_id: "V_E7mq8bv4g", title: "Functions Of Protein In The Body - How The Body Uses Proteins | MooMooMath and Science" },
  ],
  "Testing for amino acids and proteins": [
    { youtube_id: "wmhmAESv72E", title: "Qualitative Analysis of Amino Acids - Amrita University | Amrita Vlab" },
  ],
  "Isolating and purifying proteins": [
    { youtube_id: "lDWL_EEhReo", title: "Protein Isolation (Electrophoresis, Isoelectric Focusing, Chromatography) & Protein Analysis 🧐 🧪 | Medicosis Perfectionalis" },
  ],
  "Measuring and identifying proteins": [
    { youtube_id: "lDWL_EEhReo", title: "Protein Isolation (Electrophoresis, Isoelectric Focusing, Chromatography) & Protein Analysis 🧐 🧪 | Medicosis Perfectionalis" },
  ],
  "Carbohydrates": [
    { youtube_id: "AC5yGU7EfBI", title: "Carbohydrates | Biochemistry | Dr Matt & Dr Mike" },
  ],
  "Lipids": [
    { youtube_id: "7dmoH5dAvpY", title: "Lipids - Fatty Acids, Triglycerides, Phospholipids, Terpenes, Waxes, Eicosanoids | The Organic Chemistry Tutor" },
  ],
  "Nucleosides, nucleotides and nucleic acids": [
    { youtube_id: "gJiDeKS_T7A", title: "Introduction to Nucleic Acids, Nucleosides and Nucleotides | Biochemistry Basics | PC Biochemistry" },
  ],
  "Effects of acid and alkali on nucleic acids": [
    { youtube_id: "XtXfHclIrxg", title: "Denaturation and Renaturation of DNA | Frank Lectures" },
  ],
  "Viruses": [
    { youtube_id: "8FqlTslU22s", title: "Viruses (Updated) | Amoeba Sisters" },
  ],
  "Bacteria": [
    { youtube_id: "ORB866QSGv8", title: "Bacteria (Updated) | Amoeba Sisters" },
  ],
  "Identifying and classifying bacteria": [
    { youtube_id: "8IJRzcPC9wg", title: "Taxonomy of Bacteria: Identification and Classification | Professor Dave Explains" },
  ],
  "Fungi": [
    { youtube_id: "m4DUZhnNo4s", title: "Fungi: Death Becomes Them - CrashCourse Biology #39 | CrashCourse" },
  ],
  "Plants: common features and simple land plants": [
    { youtube_id: "A_DF246uVlU", title: "Plants: Diversity, Structure, & Adaptations | Amoeba Sisters" },
  ],
  "Seed plants: gymnosperms and angiosperms": [
    { youtube_id: "tnIi9fzXPXk", title: "Why Do Flowers Exist? (Gymnosperms & Angiosperms): Crash Course Botany #9 | CrashCourse" },
  ],
  "Simple invertebrates": [
    { youtube_id: "Fz_x4rPROaM", title: "Invertebrate Characteristics and Phyla | Southwest Science" },
  ],
  "Annelids, molluscs, arthropods and echinoderms": [
    { youtube_id: "Fz_x4rPROaM", title: "Invertebrate Characteristics and Phyla | Southwest Science" },
    { youtube_id: "pYgN-YwZC50", title: "Phylum Annelida Part 1: General Characteristics | Professor Dave Explains" },
  ],
  "Vertebrates": [
    { youtube_id: "kgZRZmEc9j4", title: "Chordates - CrashCourse Biology #24 | CrashCourse" },
  ],
  "How plants are adapted to where they live": [
    { youtube_id: "8ewLNzC0NVA", title: "Study of Adaptation of Xerophytes and Hydrophytes | amritacreate" },
  ],
  "How animals are adapted to where they live": [
    { youtube_id: "dcr6HKLvRiM", title: "B4.1 Adaptations to the Environment [IB Biology SL/HL] | Sirius Revision" },
  ],
  "Nutrition in plants": [
    { youtube_id: "w_x-WDdQdxI", title: "Plant Nutrition | Plants | Biology | FuseSchool | FuseSchool - Global Education" },
  ],
  "Nutrition in animals": [
    { youtube_id: "waamP1uq1Ck", title: "ANIMAL NUTRITION Made EASY 💥 | Complete JAMB & WAEC 2026 Biology Lesson (With Past Questions) | EXCELLENT SIMPLIFIED ACADEMY" },
  ],
  "Respiration": [
    { youtube_id: "eJ9Zjc-jdys", title: "Cellular Respiration (UPDATED) | Amoeba Sisters" },
    { youtube_id: "ZB7uA5o0mS4", title: "The Respiratory System | Professor Dave Explains" },
  ],
  "Transport in plants": [
    { youtube_id: "DhyYtT1K844", title: "Xylem and Phloem - Transport in Plants | Biology | FreeAnimatedEducation | Free Animated Education" },
  ],
  "Circulation in animals": [
    { youtube_id: "0yiokickRgY", title: "Animal Circulatory Systems — Open vs. Closed Circulatory | LearnStalk" },
    { youtube_id: "_vZ0lefPg_0", title: "Circulatory System and Pathway of Blood Through the Heart | Amoeba Sisters" },
  ],
  "Excretion": [
    { youtube_id: "q5qaGHfdmYM", title: "Excretory System and the Nephron | Amoeba Sisters" },
  ],
  "Reproduction in plants": [
    { youtube_id: "g2Y_IlEWXyE", title: "GCSE & KS3 Biology - Plant Reproduction | Anatomy & Pollination | Cognito" },
  ],
  "Reproduction in animals": [
    { youtube_id: "nEp-g9TlZ4g", title: "The Circle of Life: How Living Things Reproduce | Next Generation Science" },
    { youtube_id: "N-FJTL0okjI", title: "REPRODUCTION IN ANIMALS-Reproduction in human beings | MANIFESTED PUBLISHERS" },
  ],
  "Growth and development": [
    { youtube_id: "dVWOObr7Jc8", title: "Lesson 1 Introduction to Growth and Development | JUMA NYAMAWI" },
  ],
  "Laboratory hazards and how to prevent them": [
    { youtube_id: "B6Y2-Nsuk-c", title: "Biology Form 4 - Topic 1.2 Safety and Rules in a Biology Laboratory | FOR Women" },
    { youtube_id: "8queMM7VVfw", title: "Chemical Hazards / Lab Safety Video Part 4 | BioNetwork" },
  ],
  "First aid in the laboratory": [
    { youtube_id: "Qz1AyzCuyws", title: "First Aid in Laboratory | Insight Tutorials" },
  ],
  "Measuring in biology": [
    { youtube_id: "itQOnTgZyqc", title: "Measurements in Biology (Biology) | Binogi International" },
  ],
  "Common apparatus and what it is for": [
    { youtube_id: "chODOKSPJS4", title: "Lab Tools and Equipment - Know your glassware and become an expert Chemist! | Chemistry | Free Animated Education" },
  ],
  "Parts of the compound microscope": [
    { youtube_id: "N4D0BKrXVbk", title: "Parts of the Compound Microscope | Biology Labs" },
  ],
  "Magnification and resolution": [
    { youtube_id: "BIlFl79uEsw", title: "MICROSCOPES 1: Light vs Electron | Magnification vs Resolution | A-Level Biology (AQA, OCR, Edexcel) | STEMrevise" },
  ],
  "Using the microscope step by step": [
    { youtube_id: "ghdWc94ZIYU", title: "How do you use a Light Microscope? A step-by-step guide! | YouTooBio" },
  ],
  "The dissecting microscope and microscope care": [
    { youtube_id: "D_KNey_rMkg", title: "Microscope cleaning and maintenance | Initiative for Medical Equipment Sustainability" },
  ],
  "Measuring cells with a microscope": [
    { youtube_id: "dwiIzcLv5JQ", title: "Basic Microscopy – Ocular Micrometer Calibration | Centers for Disease Control and Prevention (CDC)" },
    { youtube_id: "E_NiyAt7pRM", title: "Calculating cell size when looking through a microscope | Peter Stanley" },
  ],
  "How to make a biological drawing": [
    { youtube_id: "VW8lPFOnFv8", title: "Biological drawings tutorial | Caroline Flynn" },
  ],
  "Scale and the magnification of a drawing": [
    { youtube_id: "0ootY7X9eGw", title: "Biological Drawing - Scale Bar and Magnification (Science 10 AB) | Science with Sheehan" },
  ],
  "Preparing a temporary slide: onion cells": [
    { youtube_id: "6gIneqf6pYU", title: "Onion Peel Under the Microscope | How to Prepare Stained Temporary Mount of Onion Peel | Manocha Academy" },
  ],
  "Comparing plant and animal cells": [
    { youtube_id: "F-aP2KKP3bM", title: "Comparing Plant and Animal Cells | pascoscientific" },
  ],
  "Osmosis in living cells": [
    { youtube_id: "jTDATlaBV-o", title: "Osmosis in Potato Strips - Bio Lab | Science Sauce" },
  ],
  "Mitosis in an onion root tip": [
    { youtube_id: "h8j_yJ0ph2A", title: "Mitosis Experiment Onion Root Tip Procedure | Manocha Academy" },
  ],
  "Modelling Mendel's laws": [
    { youtube_id: "dzS59W0eemk", title: "Demonstration of Mendel's Monohybrid Cross - Dr.A.Anita Margret ,Dept of Biotech,BHC,SHINDHANA S | Anita Margret" },
  ],
  "Using a key to identify organisms": [
    { youtube_id: "wpKulkADzBk", title: "Dichotomous Keys: Identification Achievement Unlocked | Amoeba Sisters" },
  ],
  "Sampling a habitat": [
    { youtube_id: "RhMOCxXcDrQ", title: "Sampling with Quadrats - GCSE Biology Required Practical | Malmesbury Education" },
    { youtube_id: "1IKd4ws5lmE", title: "Sampling: Quadrats & Transects | Launchpad Learning" },
  ],
  "Testing one factor: a fair experiment and its report": [
    { youtube_id: "Xl092pysbX8", title: "AP Biology - Controlled Experiment Variables Review 2023 | Mr. Chipman - Biology" },
  ],
  "The dissecting kit and biological wares": [
    { youtube_id: "uYjC9Kol5fM", title: "Dissection Tools: Names and Uses | Lasseter’s Lab" },
  ],
  "Cutting and staining plant sections": [
    { youtube_id: "S2aVNqnnPts", title: "Freehand Sectioning and Staining | Ethel Ruth" },
  ],
  "Simple plant tissues": [
    { youtube_id: "M-qDzKG3RB0", title: "Types of Plant Tissues | Professor Dave Explains" },
  ],
  "Xylem and phloem": [
    { youtube_id: "jp9BBvYIrG0", title: "A-Level Biology - Xylem & Phloem - Structure | Function | Distribution (2027/28 exams) | Cognito" },
  ],
  "Inside the stem": [
    { youtube_id: "k8zRlOn3adA", title: "Anatomy of Stem | Anatomy of Flowering Plants | Biology | Khan Academy | Khan Academy India - English" },
  ],
  "Inside the root": [
    { youtube_id: "JB77lRQd89g", title: "Anatomy of the Root | Chapter 6 | Biology | Khan Academy | Khan Academy India - English" },
  ],
  "Inside the leaf": [
    { youtube_id: "_y-HCi7mJjM", title: "Leaf Structure and Function | BOGObiology" },
  ],
  "Types of fruits": [
    { youtube_id: "UdsaMnXQL4g", title: "Dr.D's Botany: Types of Fruits | Geeky_Gardener" },
  ],
  "Seeds: bean and maize": [
    { youtube_id: "fXavzmrtY4Y", title: "Inside a bean seed and a maize grain | Biology 05.11 | NEET | EddyLearn" },
    { youtube_id: "taaiH3XdSxw", title: "Seeds and Germination Explained | Science Sauce" },
  ],
  "How fruits and seeds are spread": [
    { youtube_id: "06sbmWAzoys", title: "Seed Dispersal | Reproduction in Plants | Don't Memorise | Sri Chaitanya Academy NEET" },
  ],
  "Dissecting a small mammal": [
    { youtube_id: "Lh_O5SA-zpM", title: "Dissection of a rat by Dr. Bbosa Science | DigitalteachersUganda" },
  ],
  "From tissue to slide: histology": [
    { youtube_id: "jYhJIVy13gk", title: "How Scientists Turn Tissue Into Microscope Slides 🧬 (Virtual Lab) | yourgenome" },
    { youtube_id: "0U5J_unEM-Q", title: "Histology Fundamentals: The Complete Overview | The Noted Anatomist" },
  ],
  "Epithelial and connective tissues": [
    { youtube_id: "oe-Z9t0KBfU", title: "Types of Tissue Part 1: Epithelial Tissue | Professor Dave Explains" },
    { youtube_id: "0z9rF2kJaXs", title: "Connective Tissue | Everything you need to know! | Dr Matt & Dr Mike" },
  ],
  "Muscular and nervous tissues": [
    { youtube_id: "loUGxUVMQYM", title: "Excitable Tissues | Nervous, Muscle, and Endocrine | Dr Matt & Dr Mike" },
  ],
  "Small organisms under the microscope": [
    { youtube_id: "iHPDW12kG8k", title: "Top 13 Water Microorganisms Under the Microscope: A Beginner's Guide | Microbehunter" },
  ],
  "Sorting animals into groups": [
    { youtube_id: "3y1dTsyfNQ4", title: "Animals: Tour of 9 Phyla | Amoeba Sisters" },
  ],
  "Testing foods and enzyme action": [
    { youtube_id: "5BkPVT1-nwc", title: "A-level BIOCHEMICAL TESTS- test for starch, reducing sugars, non-reducing sugars, proteins, lipids | Miss Estruch Biology" },
  ],
  "Photosynthesis, transpiration and respiration": [
    { youtube_id: "id0aO_OdFwA", title: "Rates Of Photosynthesis - GCSE Science Required Practical | Malmesbury Education" },
    { youtube_id: "_vzOM6AwzVc", title: "Science Experiment #7: Plant Respiration | MFC Online" },
  ],
  "Elements, compounds, mixtures and reaction types": [
    { youtube_id: "TR2iR3CZLcw", title: "Types of Matter - Elements, Compounds, Mixtures, and Pure Substances | The Organic Chemistry Tutor" },
  ],
  "The mole and molar mass": [
    { youtube_id: "74-X94OP2XI", title: "Avogadro's Number, The Mole, Grams, Atoms, Molar Mass Calculations - Introduction | The Organic Chemistry Tutor" },
  ],
  "Balancing equations and stoichiometry": [
    { youtube_id: "e_C-V5vJv80", title: "Introduction to Balancing Chemical Equations | The Organic Chemistry Tutor" },
  ],
  "Limiting reactant, yield and solution concentration": [
    { youtube_id: "CK2yK_JTUH4", title: "Stoichiometry - Limiting & Excess Reactant, Theoretical & Percent Yield - Chemistry | The Organic Chemistry Tutor" },
  ],
  "Trends in the periodic table": [
    { youtube_id: "hePb00CqvP0", title: "The Periodic Table: Atomic Radius, Ionization Energy, and Electronegativity | Professor Dave Explains" },
  ],
  "Hybridisation and shapes of molecules": [
    { youtube_id: "Q9-JjyAEqnU", title: "VSEPR Theory and Molecular Geometry | Professor Dave Explains" },
    { youtube_id: "pdJeQUd2g_4", title: "Hybridization of Atomic Orbitals - Sigma & Pi Bonds - Sp Sp2 Sp3 | The Organic Chemistry Tutor" },
  ],
  "Polarity and intermolecular forces": [
    { youtube_id: "wYZg1j7o2x4", title: "Polarity and Intermolecular Forces Made Easy | Mr. Causey" },
  ],
  "Kinetic theory and states of matter": [
    { youtube_id: "robEY-idcLU", title: "Kinetic Molecular Theory and the Ideal Gas Laws | Professor Dave Explains" },
  ],
  "Hess's law and bond energies": [
    { youtube_id: "2ixEf2zpR8E", title: "Hess's Law Problems & Enthalpy Change - Chemistry | The Organic Chemistry Tutor" },
    { youtube_id: "0Tm6JMeYX5g", title: "Bond Energy Calculations & Enthalpy Change Problems, Basic Introduction, Chemistry | The Organic Chemistry Tutor" },
  ],
  "Rates of reaction": [
    { youtube_id: "JpoOfrPKgmM", title: "Factors Affecting the Rate of the Reaction - Chemical Kinetics | The Organic Chemistry Tutor" },
  ],
  "Le Chatelier's principle": [
    { youtube_id: "bNcTt3l3Q8k", title: "Le Chatelier's Principle | The Organic Chemistry Tutor" },
  ],
  "Salts and titration": [
    { youtube_id: "jfydLhsYPPw", title: "Titration - Preparing a Soluble Salt | Dr Lawrenson" },
    { youtube_id: "1U3CamQOfWo", title: "Acid-Base Titrations - Method and Calculation | GCSE Chemistry | Science Workshop" },
  ],
  "Types of radiation and nuclear equations": [
    { youtube_id: "cPRFF-eCGT8", title: "Alpha Particles, Beta Particles, Gamma Rays, Positrons, Electrons, Protons, and Neutrons | The Organic Chemistry Tutor" },
  ],
  "Half-life and uses of radioactivity": [
    { youtube_id: "IDkNlU7zKYU", title: "Half life | Radioactivity | Physics | FuseSchool | FuseSchool - Global Education" },
    { youtube_id: "GxHnl801uhU", title: "Half Life Chemistry Problems - Nuclear Radioactive Decay Calculations Practice Examples | Nurse Bright" },
  ],
  "What organic chemistry is and why it matters": [
    { youtube_id: "PmvLB5dIEp8", title: "What Is Organic Chemistry?: Crash Course Organic Chemistry #1 | CrashCourse" },
  ],
  "Allotropes of carbon and fullerenes": [
    { youtube_id: "BNAZO1FplaQ", title: "Allotropes of Carbon - Graphite, Diamond, Graphene, & Fullerenes | The Organic Chemistry Tutor" },
  ],
  "Hybridisation and the shapes of molecules": [
    { youtube_id: "pdJeQUd2g_4", title: "Hybridization of Atomic Orbitals - Sigma & Pi Bonds - Sp Sp2 Sp3 | The Organic Chemistry Tutor" },
  ],
  "Electronic effects: why some places react": [
    { youtube_id: "5BSQG2sbrQw", title: "Carbocation Stability - Hyperconjugation, Inductive Effect & Resonance Structures | The Organic Chemistry Tutor" },
    { youtube_id: "-JrFIB3DYzk", title: "Inductive Effect | Organic Chemistry | Najam Academy" },
  ],
  "Separating and purifying organic compounds": [
    { youtube_id: "LBkjZ5Czigk", title: "Separation and Purification of Organic Compounds | John Michael Ruiz" },
  ],
  "Finding which elements are present": [
    { youtube_id: "FUo428guKt0", title: "Detection of Elements: Lassaigne’s Test - MeitY OLabs | amritacreate" },
  ],
  "Empirical and molecular formulae": [
    { youtube_id: "JeSSucG-CVw", title: "Empirical Formula & Molecular Formula Determination From Percent Composition | The Organic Chemistry Tutor" },
  ],
  "Functional groups and homologous series": [
    { youtube_id: "yc92VqjapAw", title: "Homologous series, Functional group and Introduction to naming of organic compounds part 1 | Science Access" },
  ],
  "Naming organic compounds": [
    { youtube_id: "mlZHT4DI3Zo", title: "IUPAC Nomenclature Made Easy | Organic Chemistry Naming. | Nurse Bright" },
  ],
  "Isomers and stereochemistry": [
    { youtube_id: "q3_UBRKzkHQ", title: "Isomers: Structural Isomers vs Stereoisomers | 5.1 Organic Chemistry | Chad's Prep" },
  ],
  "Breaking bonds: radicals, carbocations and reaction types": [
    { youtube_id: "2X6R-5RQlCU", title: "Homolytic and Heterolytic Bond Cleavages | The Organic Chemistry Tutor" },
    { youtube_id: "Efh5GkVbhEc", title: "Organic Chemistry - Reaction Mechanisms - Addition, Elimination, Substitution, & Rearrangement | The Organic Chemistry Tutor" },
  ],
  "Rates and mechanisms: SN1 and SN2": [
    { youtube_id: "yrvV85H737o", title: "Nucleophilic Substitution Reactions - SN1 and SN2 Mechanism, Organic Chemistry | The Organic Chemistry Tutor" },
  ],
  "Alkanes": [
    { youtube_id: "ryHnC0wqTTo", title: "Alkanes: Crash Course Organic Chemistry #6 | CrashCourse" },
  ],
  "Alkenes": [
    { youtube_id: "83Is-rouV-U", title: "GCSE Chemistry - Addition Reactions of Alkenes | Cognito" },
  ],
  "Alkynes": [
    { youtube_id: "kz6TorL9aho", title: "Alkynes - Organic Chemistry | Definition, Nomenclature and Reactions of Alkynes Organic Chemsitry | Excellence Academy" },
  ],
  "Alkyl halides": [
    { youtube_id: "4Qxbpo8eVOM", title: "Alkyl Halides | Andrey K" },
  ],
  "Alcohols and ethers": [
    { youtube_id: "j04zMFwDeDU", title: "Alcohols, Ethers, and Epoxides: Crash Course Organic Chemistry #24 | CrashCourse" },
  ],
  "Aldehydes and ketones": [
    { youtube_id: "-fBPX-4kFlw", title: "An Overview of Aldehydes and Ketones: Crash Course Organic Chemistry #27 | CrashCourse" },
  ],
  "Carboxylic acids and their derivatives": [
    { youtube_id: "iU0yt2XkUCU", title: "Carboxylic Acids and Their Derivatives | Professor Dave Explains" },
  ],
  "Amines and nitriles": [
    { youtube_id: "vjefcCctL6Q", title: "Amines | A level Chemistry Ultimate Guide | The Chemistry Tutor" },
  ],
  "Group 1: the alkali metals": [
    { youtube_id: "TGZs93DzMDY", title: "GCSE Chemistry - Group 1 Elements - Alkali Metals | Properties | Reactivity (2027/28 exams) | Cognito" },
  ],
  "Group 2: the alkaline earth metals": [
    { youtube_id: "NVuQ1jSf-5Y", title: "Alkaline Earth Metals | Chemistry | The Organic Chemistry Tutor" },
  ],
  "Group IVA: carbon to lead": [
    { youtube_id: "63pSwsTJCbs", title: "Periodic Table Part 5: Carbon Group (C, Si, Ge, Sn, Pb, Fl) | Professor Dave Explains" },
  ],
  "Selected metals and non-metals": [
    { youtube_id: "GCknNqHHSK8", title: "kcse 2026 revision. whole summary of sulphur and it's compounds in one page | James Mariita ( The ocean of chemistry)" },
    { youtube_id: "yH54DlsMTPE", title: "MSCE FORM 3 CHEMISTRY NITROGEN AND ITS COMPOUNDS LESSON 1 | BLACKSLIDES ONLINE SECONDARY SCHOOL" },
    { youtube_id: "XzObgWiZsog", title: "kcse 2023 one page whole topic summary of chlorine and it's compounds | James Mariita ( The ocean of chemistry)" },
  ],
  "Introduction to transition metals": [
    { youtube_id: "m0Uj7mSC6HU", title: "Transition metals and their properties | Matter | Chemistry | FuseSchool | FuseSchool - Global Education" },
    { youtube_id: "kCM2mSb4qIU", title: "Transition Metals | Periodic table | Chemistry | Khan Academy | Khan Academy Organic Chemistry" },
  ],
  "Laboratory rules and safety": [
    { youtube_id: "_X6cCpONibE", title: "General Safety in Laboratory | Workplace Safety and Health Council" },
  ],
  "Laboratory glassware and equipment": [
    { youtube_id: "RwBUgVDeRqw", title: "Common Scientific Glassware and the Undergraduate Chemistry Laboratory | Professor Dave Explains" },
  ],
  "Reading instruments and keeping a notebook": [
    { youtube_id: "MMiIVfh7k_Q", title: "Chemistry Lab Skills: Maintaining a Lab Notebook | UTSC DPES" },
  ],
  "Primary and secondary standards": [
    { youtube_id: "PcjQq3jelDQ", title: "Primary standard vs secondary standard | Definition, Properties and Uses | pharmachem insights" },
  ],
  "Preparing and diluting solutions": [
    { youtube_id: "A2YyIo8vSCA", title: "Solution Preparation | Carolina Science" },
    { youtube_id: "MG86IFZi_XM", title: "How to Dilute a Solution | Carolina Science" },
  ],
  "Carrying out a titration": [
    { youtube_id: "WAXPw-7aTnw", title: "In The Lab: How to do a titration – properly. | AUT - Auckland University of Technology" },
  ],
  "Choosing an indicator": [
    { youtube_id: "JsWyCNTqttg", title: "pH titration curves and choosing an indicator | Chemistry Hacks by Wendy Winnard" },
  ],
  "Calculating concentration from a titration": [
    { youtube_id: "GsmnvLlSHNM", title: "2025 Titration Chemistry Practical Question: How to answer Chemistry Practical Titration Question. | Excellence Academy" },
  ],
  "Percentage purity and water of crystallisation": [
    { youtube_id: "W-uylP0GDqk", title: "Water of crystallization calculations | Nurse Bright" },
    { youtube_id: "lSkmD4D3M-M", title: "Percentage Purity - Chemistry | Miss Martins Maths and Science" },
  ],
  "Oxidation, reduction and half-equations": [
    { youtube_id: "fdbrhQAM9Gw", title: "Half Reaction Method, Balancing Redox Reactions In Basic & Acidic Solution, Chemistry | The Organic Chemistry Tutor" },
  ],
  "Titrations with potassium tetraoxomanganate(VII)": [
    { youtube_id: "ci4cHGLVZQY", title: "Redox Titration between MnO4- and Fe2+ | Rugby School Chemistry" },
  ],
  "Iodine and thiosulphate titrations": [
    { youtube_id: "Ojxxzi9Zt1Q", title: "KAC31.4 - Titrations II (Redox): Iodine/Thiosulfate Titrations | KEGS Chemistry" },
  ],
  "First tests and identifying gases": [
    { youtube_id: "QH-7X5STCO4", title: "GCSE Chemistry - Testing for Gases - Hydrogen/Chlorine/Oxygen/CO2 (2027/28 exams) | Cognito" },
  ],
  "Testing for cations": [
    { youtube_id: "OeunwLOhlJQ", title: "Tests for cations for IGCSE and O Level Chemistry | The A Plus Squad" },
  ],
  "Testing for anions": [
    { youtube_id: "q0sBJvy_Pow", title: "Tests for anions for IGCSE and O Level Chemistry | The A Plus Squad" },
  ],
  "Finding an amount by weighing a precipitate": [
    { youtube_id: "vra0wtZVFkw", title: "How to do Gravimetric Analysis in Chemistry (with calculations and examples!) | The Bald Chemistry Teacher" },
  ],
  "Accuracy, precision and errors": [
    { youtube_id: "G1CIDPi9gFo", title: "Lecture: Errors, Uncertainty, Accuracy, and Precision | Maxwell Ross" },
  ],
  "Tables, graphs and the laboratory report": [
    { youtube_id: "wnGX1mYkH_M", title: "Interpreting Graphs in Chemistry | Melissa Maribel" },
    { youtube_id: "ihq8auJ8O-A", title: "How to Write a Chemistry Lab Report | Old School Chemistry" },
  ],
  "Safety with organic chemicals": [
    { youtube_id: "X9uvXbbm4Ug", title: "Organic lab safety video | Alex Bugarin" },
  ],
  "Apparatus and techniques for organic work": [
    { youtube_id: "lNSeK0ZCwvY", title: "Reflux-Chemistry Laboratory Technique | Ladderane" },
  ],
  "Recording data and writing up unknowns": [
    { youtube_id: "eWuRVq7HBHo", title: "How to Set Up a Lab Notebook in Organic Chemistry | OrgoChemist" },
  ],
  "First look and the ignition test": [
    { youtube_id: "yS2TPusBD4Q", title: "Ignition Test - Organic Qualitative Analysis🕶DDD | Dr. DDD" },
    { youtube_id: "jkTeWkmfNMs", title: "Identification Tests For Organic Compound |preliminary and Ignition Test| Organic Chemistry | Dr. Saima Lectures" },
  ],
  "Melting point": [
    { youtube_id: "c-_N8grg-OY", title: "Melting Point Determination | Organic Chemistry Lab | Educator.com" },
  ],
  "Boiling point": [
    { youtube_id: "74vCYTIHo5Q", title: "Boiling Point Using ThieleTube | Lisa Nichols" },
  ],
  "Solubility tests": [
    { youtube_id: "DeRuI9ekYWE", title: "Solubility Tests for Organic Compounds | Tyler Johns" },
  ],
  "Testing for nitrogen, sulphur and halogens": [
    { youtube_id: "FUo428guKt0", title: "Detection of Elements: Lassaigne’s Test - MeitY OLabs | amritacreate" },
  ],
  "Testing for unsaturation": [
    { youtube_id: "mxvB1xLmPI4", title: "Test for unsaturation : Organic qualitative analysis | vibzz lab" },
  ],
  "Testing for alcohols and phenols": [
    { youtube_id: "xotWCss9bVI", title: "Tests for Alcohols - MeitY OLabs | amritacreate" },
    { youtube_id: "xz7ylf6uCiU", title: "ALCOHOLS AND PHENOLS | John Michael Ruiz" },
  ],
  "Testing for aldehydes and ketones": [
    { youtube_id: "-QQ8P_CKoqc", title: "Organic Chemistry Lab: Fehling's test for aldehyde and ketone | Marecela Diloy" },
    { youtube_id: "Cfv63qSKYU4", title: "Aldehyde vs Ketone 🔬 How to Identify Them? | Fehling’s + Tollens’ + Benedict’s Tests Explained | Proton Institute of Chemistry (PIC)" },
  ],
  "Testing for carboxylic acids and esters": [
    { youtube_id: "s-O7UpF_Fe0", title: "Test for Carboxylic Acids | vibzz lab" },
  ],
  "Testing for amines and amides": [
    { youtube_id: "j5jgMUWri8U", title: "Tests for Amines - MeitY OLabs | amritacreate" },
    { youtube_id: "YXhyPNnDQSE", title: "Tests for Amides | Udayana Ranatunga" },
  ],
  "Identifying an unknown step by step": [
    { youtube_id: "zMuPxeIiiNA", title: "Identifying unknown organic compounds: solubility, functional group and spectra tests. | Federation University - CAD" },
    { youtube_id: "iv5CHEwR0e8", title: "Testing for Functional Groups (Alkane | Alkene | Carboxylic Acid | Alcohol) - Chemistry Experiment | Lab Adventures" },
  ],
  "Molar mass of an organic acid by titration": [
    { youtube_id: "94Ma5W302jI", title: "Lab 6 Acid Base Titration, Determination of Molar Mass of an Acid | Divan Fard" },
  ],
  "Back titration: aspirin and esters": [
    { youtube_id: "_u812cleGFU", title: "CHM256 || Back Titration: Determination of Acetyl Salicylic Acid in Aspirin Tablets | Betty's" },
  ],
  "Vitamin C by iodine titration": [
    { youtube_id: "m-oVOTTmbdE", title: "Lab8 vitamin C and iodine titration | AUGCHEM" },
  ],
  "Commercial law and the sale of goods": [
    { youtube_id: "pBZjFomE9cA", title: "Introduction to the Law of Sale of Goods | Dr. Esther Katende Magezi" },
  ],
  "Formation, capacity and form": [
    { youtube_id: "rIAvpN0gDOQ", title: "The Contract of Sale of Goods | Law Minstrel" },
  ],
  "Kinds of goods": [
    { youtube_id: "Zw8KqNL7mcg", title: "Sale of Goods: Introduction 2 | JCC Law Tutorials" },
  ],
  "Conditions, warranties and representations": [
    { youtube_id: "gHaFtCq4Jpg", title: "Sale of Goods: Terms of Contract- Condition and Warranty | Law Minstrel" },
  ],
  "Implied terms as to title": [
    { youtube_id: "FfwzUYlBYm0", title: "Sale of goods. Implied term as to title. | LAW SCHOOL MADE EASY" },
  ],
  "Sale by description and by sample": [
    { youtube_id: "FzzxG-ZOXRE", title: "Sale of goods. Sale by description. | LAW SCHOOL MADE EASY" },
    { youtube_id: "gpZzLNxJwtg", title: "Sale of goods. Sale by sample. | LAW SCHOOL MADE EASY" },
  ],
  "Quality and fitness for purpose": [
    { youtube_id: "I4umzqYmwO4", title: "SALE OF GOODS- IMPLIED CONDITIONS/TERMS AND IMPLIED WARRANTIES | Matalo Simon Peter" },
  ],
  "Exclusion clauses and consumer protection": [
    { youtube_id: "2lXuEuuy5pg", title: "Contract law. Exemption/Exclusion clauses | LAW SCHOOL MADE EASY" },
  ],
  "Passing of property": [
    { youtube_id: "QTq01N3yiF0", title: "PASSING OF PROPERTY | SALE OF GOODS | COMMERCIAL TRANSACTIONS | Qwuiga" },
  ],
  "Risk and frustration of the goods": [
    { youtube_id: "CcwFiEnICrs", title: "SALE OF GOODS- PASSING OF PROPERTY/ RISK BETWEEN THE SELLER AND BUYER | Matalo Simon Peter" },
  ],
  "Transfer of title by a non-owner": [
    { youtube_id: "PgF-2pjZOpU", title: "SALE OF GOODS- NEMO DAT QUOD NON HABET AND EXCEPTIONS | Matalo Simon Peter" },
  ],
  "Duties of seller and buyer": [
    { youtube_id: "EYVqS596vnk", title: "DUTIES OF BUYER AND SELLER. (Law of Purchase and sale, Lesson 2) | Commercial law Tutorials" },
  ],
  "Remedies of the unpaid seller": [
    { youtube_id: "Pgdk4L1SFiQ", title: "SALE OF GOODS- REMEDIES OF UNPAID SELLERS | Matalo Simon Peter" },
  ],
  "Remedies of the buyer": [
    { youtube_id: "tFTwhCht_qc", title: "SALE OF GOODS- BUYER’S REMEDIES | Matalo Simon Peter" },
  ],
  "Cheques, cards and electronic payment": [
    { youtube_id: "CU92Ng3GRDs", title: "LAW OF BANKING- CHEQUES AS NEGOTIABLE INSTRUMENTS | Matalo Simon Peter" },
  ],
  "Early calculating machines": [
    { youtube_id: "MkiH1eX9W7U", title: "Evolution of Early Calculating Devices From Bones to Machine | MultiVerse Learning" },
    { youtube_id: "CROrLQpN6dc", title: "Pascal's 1630 Machine: The First Calculator! Pascaline Review / HowTo | Chris Staecker" },
  ],
  "Generations of computers": [
    { youtube_id: "MAmdbGkLVdQ", title: "What Are the Five Generations of Computers ? | 1st - 5th Generation Computers & Technology. | Vermaak" },
  ],
  "Kinds of computers": [
    { youtube_id: "vvrdgwDnMQA", title: "TYPES OF COMPUTERS || MICROCOMPUTER || MINICOMPUTER || MAINFRAME COMPUTER || SUPERCOMPUTER | Make It Easy Education" },
  ],
  "Output devices": [
    { youtube_id: "KV_L3a0Cl3U", title: "Output Devices of Computer| (Examples and purpose) | Virtual Reality | CSPictorial" },
  ],
  "Memory and storage": [
    { youtube_id: "TQCr9RV7twk", title: "Memory & Storage: Crash Course Computer Science #19 | CrashCourse" },
  ],
  "Connecting devices: ports and peripherals": [
    { youtube_id: "fkCDXw4NzX8", title: "Every Computer Port Explained in 9 Minutes | Byte Sized Explainer" },
  ],
  "Hardware, software and people": [
    { youtube_id: "qfUZBKDh9BY", title: "Introduction To Computer System | Beginners Complete Introduction To Computer System | Learn Computer Science" },
  ],
  "Operating systems": [
    { youtube_id: "vBURTt97EkA", title: "Introduction to Operating Systems | Neso Academy" },
  ],
  "Word processors, spreadsheets and presentations": [
    { youtube_id: "XINTgUL7vTc", title: "Introduction Word Processing for Beginners | ICT RESOURCE CENTRE - CAMEROON" },
  ],
  "Networks and the Internet": [
    { youtube_id: "cNwEVYkx2Kk", title: "Introduction to Networking | Network Fundamentals Part 1 | Network Direction" },
  ],
  "The web, browsers and search": [
    { youtube_id: "BPugMsg7T40", title: "Web Browser Basics I Features/Parts Of The Web Browser | Banahene Tutorial Collections" },
    { youtube_id: "BobhB2K2REw", title: "Internet & Web Browsers Explained 💻 | Complete Computer Basics Course | SSTech Academy | SSTech Academy" },
  ],
  "Email, cloud and online services": [
    { youtube_id: "M988_fsOSWo", title: "Cloud Computing In 6 Minutes | What Is Cloud Computing? | Cloud Computing Explained | Simplilearn | Simplilearn" },
  ],
  "Information processing and society": [
    { youtube_id: "HfL7WzKiXm4", title: "\"The Impact of Technology on Society\" in 2023 | BrainBoost" },
  ],
  "Computer security and safety": [
    { youtube_id: "d30n-YxOHo4", title: "Computer Security | Types of Computer Security | Cybersecurity Course | Edureka | edureka!" },
  ],
  "Digital applications and ethics": [
    { youtube_id: "P6q5FHHtZV4", title: "Digital Ethics | Navigating Data Privacy, AI, & Surveillance for Businesses | JFcommerce" },
  ],
  "Areas of computing": [
    { youtube_id: "SzJ46YA_RaA", title: "Map of Computer Science | Domain of Science" },
  ],
  "Careers in computing": [
    { youtube_id: "jvOIGU6pF2o", title: "The REAL Best IT Career Paths for 2026 — From a SysAdmin Who’s Lived It | Jake's Tech" },
  ],
  "The future of computing": [
    { youtube_id: "sQSQBYHR0ms", title: "Quantum Computing and AI | Caleb Writes Code" },
  ],
  "A problem-solving method": [
    { youtube_id: "9gzpx7wZ2bI", title: "Problem Solving Via Computational Thinking | DataSEARCH" },
  ],
  "Flowcharts": [
    { youtube_id: "kUt0nS0yMtM", title: "Flowcharts | MrBrownCS" },
  ],
  "Pseudocode and tracing": [
    { youtube_id: "Sdt3rFFsYbI", title: "Pseudocode and Trace tables - OCR J277 2.1.2 | Teaching Computer Science" },
    { youtube_id: "qfckDdsEIq8", title: "What is Pseudocode Explained | How to Write Pseudocode Algorithm | Examples, Benefits & Steps | Learn with Whiteboard" },
  ],
  "Variables, data types and operators": [
    { youtube_id: "ghCbURMWBD8", title: "Coding Basics: Variables | Programming for Beginners | | Transcode" },
    { youtube_id: "LKFrQXaoSMQ", title: "Python variables for beginners ❎ | Bro Code" },
  ],
  "Selection: making decisions": [
    { youtube_id: "cOYB2IVSxP4", title: "Making Decisions / Selection in Python | Computing in a Nutshell" },
  ],
  "Loops: repeating steps": [
    { youtube_id: "iNO3g7S-rj4", title: "Loops - Four styles - While, For, Do While, Repeat Until | WeTeach_CS" },
  ],
  "Arrays and lists": [
    { youtube_id: "gOMW_n2-2Mw", title: "Python lists, sets, and tuples explained 🍍 | Bro Code" },
  ],
  "Functions and procedures": [
    { youtube_id: "89cGQjB5R4M", title: "Functions in Python are easy 📞 | Bro Code" },
  ],
  "Recursion": [
    { youtube_id: "m1Fjdnj_Mds", title: "Recursion Simply Explained with Code Examples - Python for Beginners | Python Simplified" },
  ],
  "Linear and binary search": [
    { youtube_id: "u46nNK4lmeE", title: "Linear and Binary Search Algorithms Explained in Python with FULL code | StudyStream+" },
  ],
  "Sorting: bubble, selection and insertion": [
    { youtube_id: "gcRUIO-8r3U", title: "Sorting: Bubble, Insertion, Selection, Merge, Quick, Counting Sort - DSA Course in Python Lecture 10 | Greg Hogg" },
  ],
  "Greedy and divide-and-conquer strategies": [
    { youtube_id: "ARvQcqJ_-NY", title: "3. Greedy Method - Introduction | Abdul Bari" },
  ],
  "Errors and testing": [
    { youtube_id: "dPQaQWyqYoc", title: "Programming Errors | Neso Academy" },
  ],
  "Efficiency and good style": [
    { youtube_id: "XMUe3zFhM5c", title: "Learn Big O notation in 6 minutes 📈 | Bro Code" },
  ],
  "Programs, languages and ethics": [
    { youtube_id: "jfVH8TMsB2E", title: "Low level vs high level languages in programming | iAmDev" },
  ],
  "Science, engineering and technology": [
    { youtube_id: "WST4aTLaPU8", title: "Science vs Technology vs Engineering: Clear Differences Explained with Examples(RiverDam & Aircraft) | Scientific Silos" },
  ],
  "A short history and philosophy of engineering": [
    { youtube_id: "ibaqq-smj5g", title: "The History of Engineering (in exactly 20 minutes) | Zach Star" },
  ],
  "The engineering family: cadres and roles": [
    { youtube_id: "WeHJIq2JaNg", title: "What is the difference between a Professional Engineer, Technologist and Technician? | Be Professional" },
  ],
  "Professional bodies and registration in Nigeria": [
    { youtube_id: "SsNqRvjkBGM", title: "NSE or COREN First? The BEST Pathway to Becoming a Registered Engineer in Nigeria. Ep.1 | Shefden Academy" },
  ],
  "The engineer's code of conduct": [
    { youtube_id: "5KZx81crb48", title: "Engineering Ethics: Crash Course Engineering #27 | CrashCourse" },
  ],
  "Ethical dilemmas and whistleblowing": [
    { youtube_id: "qOo6eJ8N124", title: "Whistleblowing & Ethical Dilemmas: Responding to Unethical Practices | UPSC PYQ Case Study | Ethics 101 by KM Pathi" },
  ],
  "Sustainable development and the SDGs": [
    { youtube_id: "xubK4T9Nc8A", title: "Sustainable Development Goals (SDGs) Explained in 10 minutes or less | Hippy In A Suit" },
  ],
  "Infrastructure, economics and nation-building": [
    { youtube_id: "j9nsDCCgp00", title: "Infrastructure - the key to development. | Macro Mark." },
  ],
  "Safety in engineering practice": [
    { youtube_id: "4f7S4voGzjk", title: "Safety Engineering Explained – A Beginner’s Guide | SafetyEngineered" },
  ],
  "Risk analysis": [
    { youtube_id: "j0e06jyjQZI", title: "What is Risk Assessment? Hazard vs Risk, 5x5 Matrix & How to Fill an RA Form | HSE Compass" },
  ],
  "Engineering skills and literacy": [
    { youtube_id: "YgaJ_T3vPRk", title: "The most important skills all engineers should learn | Brendan Hasty" },
  ],
  "Charge, current, voltage and resistance": [
    { youtube_id: "r-SCyD7f_zI", title: "Electric Current & Circuits Explained, Ohm's Law, Charge, Power, Physics Problems, Basic Electricity | The Organic Chemistry Tutor" },
  ],
  "Electric fields and capacitance": [
    { youtube_id: "gMR_P3Ysyhc", title: "Electric field, Electric Field Intensity and Electric potential | JAMB physics classes #jamb | Excellence Academy" },
    { youtube_id: "uHAnwk3o04M", title: "Capacitor and Capacitance 1 | Capacitors in Series and in Parallel #capacitor #capacitance | Excellence Academy" },
  ],
  "Magnetic fields and B-H curves": [
    { youtube_id: "8duzRUEc02w", title: "Magnetic Circuits - B-H Relationship (Magnetization Curve) | Energy Conversion Academy" },
  ],
  "Electromagnetic induction and inductance": [
    { youtube_id: "LDOa7UdfcMQ", title: "Faraday's Law of Electromagnetic Induction, Magnetic Flux & Induced EMF - Physics & Electromagnetism | The Organic Chemistry Tutor" },
  ],
  "Kirchhoff's laws and resistor networks": [
    { youtube_id: "6F_rmZ1nXFQ", title: "Kirchhoff's Voltage Law - KVL Circuits, Loop Rule & Ohm's Law - Series Circuits, Physics | The Organic Chemistry Tutor" },
  ],
  "The superposition theorem": [
    { youtube_id: "hmRGxCfJwaw", title: "Superposition Theorem With Example | Instructor Alison Academy" },
  ],
  "Thevenin's and Norton's theorems": [
    { youtube_id: "-kkvqr1wSwA", title: "Norton's Theorem and Thevenin's Theorem - Electrical Circuit Analysis | The Organic Chemistry Tutor" },
    { youtube_id: "zTDgziJC-q8", title: "Thevenin's Theorem - Circuit Analysis | The Organic Chemistry Tutor" },
  ],
  "Reciprocity and maximum power transfer": [
    { youtube_id: "X79SNOd1Izw", title: "Reciprocity Theorem | Neso Academy" },
  ],
  "RC circuits and time constant": [
    { youtube_id: "PLQrPqYlPmI", title: "RC Circuits Physics Problems, Time Constant Explained, Capacitor Charging and Discharging | The Organic Chemistry Tutor" },
  ],
  "RL and RLC circuits": [
    { youtube_id: "RR0sQeDAxgk", title: "RL Circuits - Inductors & Resistors | The Organic Chemistry Tutor" },
    { youtube_id: "XRBYHBJ-Wn8", title: "Electrical Engineering: Ch 9: 2nd Order Circuits (21 of 76) Summarize Over, Under & Critical Damping | Michel van Biezen" },
  ],
  "Single-phase alternating quantities": [
    { youtube_id: "8zMiIHVMfaw", title: "02 - Sinusoidal AC Voltage Sources in Circuits, Part 1 | Math and Science" },
  ],
  "Complex notation, impedance and admittance": [
    { youtube_id: "xKNv2gXYzlk", title: "Explained! Impedance, Admittance, Reactance, Inductance, Capacitance, Conductance, and Susceptance | Electrical PE Review" },
  ],
  "AC power, power factor and resonance": [
    { youtube_id: "Tv_7XWf96gg", title: "Power Factor Explained - The basics what is power factor pf | The Engineering Mindset" },
  ],
  "DC and AC bridges": [
    { youtube_id: "jFvVtB10B1I", title: "How To Solve The Wheatstone Bridge Circuit | The Organic Chemistry Tutor" },
    { youtube_id: "jgvSoUP6-nI", title: "Maxwell's bridge | Circuit | Electrical Instruments ( EIM ) | Lec - 47 | Education 4u" },
  ],
  "Transducers": [
    { youtube_id: "ltpkxY7UmFk", title: "Sensors vs Transducers | Complete Explanation | Instrumentation Technician Guide | Instrumentation Technician" },
  ],
  "Design thinking": [
    { youtube_id: "7Z2YffmNCeo", title: "How Design Thinking Works | DartmouthX - The Engineering of Structures Around Us" },
    { youtube_id: "gHGN6hs2gZY", title: "What Is Design Thinking? An Overview | AJ&Smart" },
  ],
  "Drawing standards, lines, scales and dimensioning": [
    { youtube_id: "ht9GwXQMgpo", title: "Understanding Engineering Drawings | The Efficient Engineer" },
  ],
  "Freehand and guided sketching": [
    { youtube_id: "Ess0dmJB2lo", title: "7.1 - Ten Basic Steps to Free Hand Sketching for Engineering Drawing | 1st Year Engineering Drawing" },
  ],
  "Orthographic projection: first and third angle": [
    { youtube_id: "heIobpUVZqc", title: "First angles vs Third angle method | Orthographic projections animation | ADTW Study" },
    { youtube_id: "dKNnTxwSS-Q", title: "Orthographic Projection from isometric view in Engineering drawing | ADTW Study" },
  ],
  "Isometric projection": [
    { youtube_id: "zKFAbmnUvGU", title: "Isometric View | How to Construct an Isometric View of an Object | ADTW Study" },
  ],
  "Sectional views": [
    { youtube_id: "B5pOFJb5S4k", title: "Sectional Orthographic Projections in Engineering Drawing | Complete Guide | ADTW Study" },
    { youtube_id: "6bCZtMPWLwk", title: "How to do Sectioning Drawing Easily. | Eng2000" },
  ],
  "Conic sections": [
    { youtube_id: "1Br-e6UoNO8", title: "How to Draw Ellipse by four centre method in Engineering Drawing | ADTW Study" },
    { youtube_id: "euut-1qqWX8", title: "Ellipse by Concentric Circle Method | Engineering Drawing | ADTW Study" },
  ],
  "Sketches and constraints in CAD": [
    { youtube_id: "EnNPCfIxpX8", title: "Sketch Constraints Made Easy in Autodesk Fusion [UPDATED!] | Autodesk Fusion" },
  ],
  "Solid modelling features": [
    { youtube_id: "cIKOwZhzh6Q", title: "Mastering SOLIDWORKS : Extrude, Revolve, Sweep, and Loft Features Explained | SOLID CAD Tutorials" },
  ],
  "Surface and sheet metal modelling": [
    { youtube_id: "4rndxiRc0Xc", title: "Sheet Metal Beginner Tutorial (Angle Bracket) | Onshape" },
  ],
  "Material selection": [
    { youtube_id: "w7DSXOmO6n4", title: "Mastering Material Selection: An Expert's Step-by-Step Guide for Design Engineers | An Engineer's Eye" },
    { youtube_id: "jy7XrHhWJUk", title: "How Mechanical Engineers Select the Right Material | Engineering Gone Wild" },
  ],
  "Rendering": [
    { youtube_id: "ewRzgxK0wLk", title: "Tutorial: Creating Realistic Renderings in Fusion 360 | Autodesk Fusion 360 | Autodesk Fusion" },
  ],
  "Simulation for design": [
    { youtube_id: "boSLQYhDXoE", title: "What is Finite Element Analysis? FEA explained for beginners | Unpopular Mechanics" },
    { youtube_id: "GHjopp47vvQ", title: "Understanding the Finite Element Method | The Efficient Engineer" },
  ],
  "What a fluid is and its density": [
    { youtube_id: "Tu7j7pvAu9g", title: "Fluid Mechanics Introduction Part 1: Definition, Branches, Properties, Basic Formulas and Units. | Excellence Academy" },
  ],
  "Viscosity": [
    { youtube_id: "VvDJyhYSJv8", title: "Understanding Viscosity | The Efficient Engineer" },
  ],
  "Surface tension, capillarity and vapour pressure": [
    { youtube_id: "WBk7mGb7TKw", title: "Surface Tension of Water, Capillary Action, Cohesive and Adhesive Forces - Work & Potential Energy | The Organic Chemistry Tutor" },
  ],
  "Pressure and its variation with depth": [
    { youtube_id: "rbz5Wid1VnA", title: "Fluids: Variation of Pressure with Depth | Jeffrey Wetter" },
  ],
  "Manometers and pressure measurement": [
    { youtube_id: "YI4RRZ3ZM7g", title: "Measuring Pressure With Barometers and Manometers | Professor Dave Explains" },
  ],
  "Forces on submerged surfaces and buoyancy": [
    { youtube_id: "ucsVXmAEZYk", title: "Fluid Statics ( Hydrostatic forces on submerged surfaces ) - Part 1 | Engineers house" },
    { youtube_id: "16HDJNoXQII", title: "Fluids, Buoyancy, and Archimedes' Principle | Professor Dave Explains" },
  ],
  "Describing flow and the continuity equation": [
    { youtube_id: "DxX6XLEdcAw", title: "Continuity Equation, Volume Flow Rate & Mass Flow Rate Physics Problems | The Organic Chemistry Tutor" },
  ],
  "Bernoulli's equation": [
    { youtube_id: "DW4rItB20h4", title: "Understanding Bernoulli's Equation | The Efficient Engineer" },
  ],
  "The momentum equation": [
    { youtube_id: "_fCv98W0L90", title: "Fluid Mechanics: The Momentum Equation | Caspar Hewett" },
  ],
  "Laminar and turbulent flow in pipes": [
    { youtube_id: "9A-uUG0WR0w", title: "Understanding Laminar and Turbulent Flow | The Efficient Engineer" },
  ],
  "Flow measurement in pipes": [
    { youtube_id: "6afeTE_cZOY", title: "Flow Measurement-Venturi meter - Fundamentals of Engineering Exam Review | Do Van Minh" },
    { youtube_id: "lyk_HloXz-E", title: "Venturi Meter Problems, Bernolli's Principle, Equation of Continuity - Fluid Dynamics | The Organic Chemistry Tutor" },
  ],
  "Dimensional analysis": [
    { youtube_id: "pBkfjNMW26Y", title: "Fluid Mechanics: Dimensional Analysis: Buckingham Pi Theorem | Study from Home with Us" },
  ],
  "Similitude and model testing": [
    { youtube_id: "IeosmNkmugs", title: "Similitude - Types of Similarity | TutorialsPoint" },
    { youtube_id: "9YUzt53kBsE", title: "Model Studies and Similitude - 4 Example Problems using Reynolds Number | Brian Bernard" },
  ],
  "Two-dimensional flow: stream function and potential": [
    { youtube_id: "kDO3EcXblwg", title: "Introductory Fluid Mechanics L13 p1 - Stream Function - 2D Incompressible Flow | Ron Hugo" },
  ],
  "Hydropower systems": [
    { youtube_id: "7Z39Ut_nhZs", title: "Introduction of Hydraulic Power Plant - Hydraulic Turbines - Fluid Mechanics | Ekeeda" },
  ],
  "Forces as vectors": [
    { youtube_id: "Gz09VNG5wJc", title: "Force Vectors and VECTOR COMPONENTS in 11 Minutes! - STATICS | Less Boring Lectures" },
  ],
  "Moments and couples": [
    { youtube_id: "QNNnPZ68STI", title: "Moment of a Force | Mechanics Statics | (Learn to solve any question) | Question Solutions" },
    { youtube_id: "uV4QDXd0ARM", title: "Couple Moments | Mechanics Statics | (Learn to solve any question) | Question Solutions" },
  ],
  "Equilibrium of rigid bodies": [
    { youtube_id: "jQDEOwrR4UU", title: "Equilibrium of Rigid Bodies (2D - Coplanar Forces) | Mechanics Statics | (Solved examples) | Question Solutions" },
  ],
  "Simple structures and machine parts": [
    { youtube_id: "_rK02neOF18", title: "Trusses Method of Joints | Mechanics Statics | Learn to Solve Questions | Question Solutions" },
  ],
  "Dry friction": [
    { youtube_id: "QsWeEPaX4Vw", title: "FRICTION in 10 Minutes! (Statics/Physics) | Less Boring Lectures" },
    { youtube_id: "4m9mGjifsOc", title: "How to Solve Dry Friction Problems | Mechanics Statics | (Solved Examples) | Daylen Explains" },
  ],
  "First moment of area and centroids": [
    { youtube_id: "KPDTI-0iuhU", title: "Calculate The First Moment of Area and the position of the Centroid.(Part one). | StudyChemE" },
  ],
  "Second moment of area": [
    { youtube_id: "Bls5KnQOWkY", title: "Understanding the Area Moment of Inertia | The Efficient Engineer" },
  ],
  "Kinematics of particles": [
    { youtube_id: "7aMiZ3b0Ieg", title: "Dynamics - Lesson 1: Introduction and Constant Acceleration Equations | Jeff Hanson" },
  ],
  "Plane motion of rigid bodies": [
    { youtube_id: "4LsLy9iJKFA", title: "Kinematics Of Rigid Bodies - General Plane Motion - Solved Problems | EzEd Channel" },
    { youtube_id: "qInzrJ3-X-c", title: "Rigid Bodies Relative Motion Analysis: Velocity Dynamics (Learn to solve any question step by step) | Question Solutions" },
  ],
  "Newton's laws and dynamics": [
    { youtube_id: "MeKprfzpwY4", title: "Newton’s Laws of Motion | JAMB and WAEC Physics tutorials #excellenceacademy #jonahemmanuel #physics | Excellence Academy" },
  ],
  "Work, energy and power": [
    { youtube_id: "_1uip4wSwXA", title: "Introduction to Work, Energy, Power and Efficiency | Engineers Academy" },
  ],
  "Impulse and momentum": [
    { youtube_id: "E13h1E_Pc00", title: "Impulse and Momentum | Professor Dave Explains" },
  ],
  "Limits": [
    { youtube_id: "YNstP0ESndU", title: "Calculus 1 - Introduction to Limits | The Organic Chemistry Tutor" },
  ],
  "Continuity": [
    { youtube_id: "joewRl1CTL8", title: "Continuity Basic Introduction, Point, Infinite, & Jump Discontinuity, Removable & Nonremovable | The Organic Chemistry Tutor" },
  ],
  "Differentiation rules": [
    { youtube_id: "V0xlG8gq7uc", title: "Derivative Rules in Minutes! | Power Rule, Product Rule, Quotient Rule & Chain Rule | Math Unlocked With Katrina" },
  ],
  "Applications of derivatives": [
    { youtube_id: "WiOdQQYLMU4", title: "Application of Derivatives - Formulas and Notes - Calculus Study Guide Review | The Organic Chemistry Tutor" },
  ],
  "First order differential equations": [
    { youtube_id: "C7nuJcJriWM", title: "Separable First Order Differential Equations - Basic Introduction | The Organic Chemistry Tutor" },
  ],
  "Linear first order equations": [
    { youtube_id: "gd1FYn86P0c", title: "First Order Linear Differential Equations | The Organic Chemistry Tutor" },
  ],
  "Partial derivatives": [
    { youtube_id: "3el8XsxI6C8", title: "How to find Partial Derivative of a function | Tambuwal Maths Class" },
    { youtube_id: "JAf_aSIJryg", title: "Partial Derivatives - Multivariable Calculus | The Organic Chemistry Tutor" },
  ],
  "Total derivatives and composite functions": [
    { youtube_id: "uWZqqba8Awk", title: "Total Derivative | Total Differentiation best introduction and explanation #jonahemmanuel | Excellence Academy" },
  ],
  "Matrices": [
    { youtube_id: "yRwQ7A6jVLk", title: "Intro to Matrices | The Organic Chemistry Tutor" },
  ],
  "Determinants and inverses": [
    { youtube_id: "3ROzG6n4yMc", title: "Determinant of 3x3 Matrices, 2x2 Matrix, Precalculus Video Tutorial | The Organic Chemistry Tutor" },
    { youtube_id: "bfCWeWCZfXY", title: "Inverse and Adjoint of a Matrix: Meaning, Representation and How to find the Inverse and Adjoint | Excellence Academy" },
  ],
  "Vector algebra": [
    { youtube_id: "pWbOisq1MJU", title: "Cross Product of Two Vectors Explained! | The Organic Chemistry Tutor" },
  ],
  "Gradient, divergence and curl": [
    { youtube_id: "m_Psx7CdvDk", title: "Best Explanation of Gradient, Divergence and Curl | Brain Station Advanced" },
  ],
  "Directional derivatives": [
    { youtube_id: "GJODOGq7cAY", title: "Directional Derivatives | What's the slope in any direction? | Dr. Trefor Bazett" },
  ],
  "Computer organisation": [
    { youtube_id: "jFDMZpkUWCw", title: "Fetch Decode Execute Cycle in more detail | Computer Science Lessons" },
  ],
  "Number systems and Boolean algebra": [
    { youtube_id: "gI-qXk7XojA", title: "Boolean Logic & Logic Gates: Crash Course Computer Science #3 | CrashCourse" },
    { youtube_id: "LpuPe81bc2w", title: "Binary Numbers and Base Systems as Fast as Possible | Techquickie" },
  ],
  "Data representation and floating point": [
    { youtube_id: "PZRI1IfStY0", title: "Floating Point Numbers - Computerphile | Computerphile" },
    { youtube_id: "bbkcEiUjehk", title: "How Floating-Point Numbers Are Represented | Spanning Tree" },
  ],
  "Algorithms: flowcharts and pseudocode": [
    { youtube_id: "XDWw4Ltfy5w", title: "Algorithms in pseudocode and flow diagrams | Cambridge GCSE Computing Online" },
    { youtube_id: "VCxKMtx1KtA", title: "GCSE Computer Science: Developing algorithms using flowcharts | Mr Goff" },
  ],
  "Data models and data structures": [
    { youtube_id: "O9v10jQkm5c", title: "Data Structures Explained for Beginners - How I Wish I was Taught | Sajjaad Khader" },
  ],
  "Searching and sorting": [
    { youtube_id: "NdN-JVubA_o", title: "Searching, Sorting and Insertion Algorithms A Level Computer Science OCR | LessonHacker" },
  ],
  "Programming paradigms": [
    { youtube_id: "sqV3pL5x8PI", title: "Programming Paradigms - Computerphile | Computerphile" },
  ],
  "MATLAB basics": [
    { youtube_id: "zr_aB7V79DE", title: "How to Write a MATLAB Program - MATLAB Tutorial | MATLAB" },
  ],
  "MATLAB scripts, functions and plots": [
    { youtube_id: "025XHJHeJtA", title: "MATLAB Files -- Scripts and Functions | MATLAB Programming for Numerical Computation" },
  ],
  "ICT fundamentals and networks": [
    { youtube_id: "3QhU9jd03a0", title: "Computer Networks: Crash Course Computer Science #28 | CrashCourse" },
  ],
  "The Internet of Things": [
    { youtube_id: "mcLEWi6Oeog", title: "9.4. Internet of Things | IOT | Explained | Computer Science | CS101 | Beginner Course | The Tech Junction" },
  ],
  "Elements of software engineering": [
    { youtube_id: "O753uuutqH8", title: "Software Engineering: Crash Course Computer Science #16 | CrashCourse" },
  ],
  "Vowels: pure vowels and diphthongs": [
    { youtube_id: "HOWV7AxL4_c", title: "English Vowel Sounds: The 12 Pure Vowels - See words in which they can be found. | Daniel Narkotey Official" },
    { youtube_id: "lI3xTvwYsa8", title: "MASTER English Pronunciation | The 8 Diphthong Vowel Sounds | Easy ENGLISH with James" },
  ],
  "Consonants and voicing": [
    { youtube_id: "6994AVhlst8", title: "Improve Your English Pronunciation: Voiced & Voiceless Consonants | ENGLISH with James · engVid" },
  ],
  "Syllables, stress and intonation": [
    { youtube_id: "Vu6UVwkUgzc", title: "Syllables and Word Stress - English Pronunciation Lesson | Oxford Online English" },
    { youtube_id: "_P7_69FeqnU", title: "Sentence Stress and Intonation in English (The Complete Guide) | Pronunciation with Emma" },
  ],
  "Lexical words: nouns, verbs, adjectives, adverbs": [
    { youtube_id: "CzHotHaXGk0", title: "Basic English Grammar - Noun, Verb, Adjective, Adverb | English with Ronnie · EnglishLessons4U with engVid" },
  ],
  "Grammatical words": [
    { youtube_id: "_h2KgQejhO8", title: "Content Vs Function Words | Grammar | Professional English | RB English Academy" },
    { youtube_id: "tZbcYTYkCNk", title: "Sentence Stress: Content and Function Words | Extra English Practice" },
  ],
  "How English words are formed": [
    { youtube_id: "VV8okCDw3Lg", title: "Word Formation Processes: Clipping, Blending, Compounding, Acronym and Folk Etymology | Rubyrose Baldovino" },
  ],
  "Collocations and confused words": [
    { youtube_id: "CqRloBkyqQs", title: "Collocations in English - Learn English Vocabulary | Oxford Online English" },
  ],
  "Types of sentences": [
    { youtube_id: "urr55rAreWc", title: "The 4 English Sentence Types – simple, compound, complex, compound-complex | Adam’s English Lessons · engVid" },
  ],
  "Tense and aspect": [
    { youtube_id: "GS1820QdeFE", title: "Tense And Aspect - All you need to know - English Grammar | Myschool" },
  ],
  "Mood and modality": [
    { youtube_id: "ZAV0wknCbUI", title: "Verb Mood and Modality (Verbs 4.0): | English Grammar Made Simple | Love Linguage" },
  ],
  "Concord: making words agree": [
    { youtube_id: "27OIlnVNZqI", title: "Concord - All you need to know | Myschool" },
  ],
  "Punctuation and capital letters": [
    { youtube_id: "gfYq2ng9s4E", title: "English Punctuation Guide - English Writing Lesson | Oxford Online English" },
  ],
  "Arguments, deduction and syllogisms": [
    { youtube_id: "0OQ8_d7kjnc", title: "LOGICAL & CRITICAL THINKING: Logic, Syllogism, Inductive & Deductive Reasoning Explained | Professor HuK (Collins Opara)" },
  ],
  "Induction, analogy, generalisation and explanation": [
    { youtube_id: "nexTlimdDw4", title: "Inductive Reasoning Generalizations versus Analogical Arguments | Professor Rogacs PCC" },
  ],
  "Common fallacies": [
    { youtube_id: "vA_lM-2fpW0", title: "Logical Fallacies Explained | Alexander Lyon Communication Coach" },
  ],
  "Reading strategies and SQ3R": [
    { youtube_id: "Etv359djp-c", title: "What is SQ3R Method and How to Use It? | Productive Fish" },
  ],
  "Making notes and writing a summary": [
    { youtube_id: "eGWO1ldEhtQ", title: "How to Write a Summary | Sprk: Free English Exercises" },
    { youtube_id: "nX-xshA_0m8", title: "How to Use Cornell Notes | Learning Strategies Center Cornell" },
  ],
  "Public speaking": [
    { youtube_id: "D43VhMVgX-k", title: "5 Public Speaking Tips for Beginners | How to Speak with Confidence In Any Situation#publicspeaking | Unforgettable Speakers | Palesa Dooms" },
  ],
  "The writing process": [
    { youtube_id: "xM7sAD_oEDk", title: "5 Steps of the Academic Writing Process | Scribbr 🎓 | Scribbr" },
  ],
  "Paragraphs and essays": [
    { youtube_id: "0IFDuhdB2Hk", title: "Writing Skills: The Paragraph | Adam’s English Lessons · engVid" },
  ],
  "Formal and informal letters": [
    { youtube_id: "PgwmAUJx248", title: "Writing Letters: formal & informal English | English with Emma · engVid" },
  ],
  "CVs and reports": [
    { youtube_id: "T3CZe5Rj_bI", title: "How to Write a Report: 7-Step Guide | Grammarly" },
  ],
  "Copyright and plagiarism": [
    { youtube_id: "B_01ernnfQY", title: "Plagiarism, Copyright, and Fair Use | Young Literates" },
  ],
  "Technology for learning English": [
    { youtube_id: "OcYi4VZmtpM", title: "Five Apps You Should Use to Improve your English | English with Lewis" },
  ],
  "The Yoruba before 1800": [
    { youtube_id: "hNNTHtjIy0s", title: "Inside the Ancient Yoruba Kingdoms: Ife, Oyo & the Rise of a West African Civilization | Shine Africa History" },
  ],
  "The Hausa states before 1800": [
    { youtube_id: "35QI3lRRlx8", title: "The Hausa States Before the 1804 Fulani Jihad | HistoryVille" },
  ],
  "The Igbo before 1800": [
    { youtube_id: "uAdJdO-nfvU", title: "The IGBOs || Pre-colonial Administration | ANCIENT WEALTH & MYSTERIES" },
    { youtube_id: "BcyCA9xupw0", title: "Origin of the Igbo People: History of Igboland #igbohistory #igbo | HistoryNG" },
  ],
  "Other peoples of Nigeria before 1800": [
    { youtube_id: "nUsjmh0ktno", title: "Kingdom of Benin Full History | Ronu Spirit" },
  ],
  "Art and culture before 1800": [
    { youtube_id: "BAClJtmjE90", title: "JSS 1 Fine Art - Nigerian Art: Ife and Benin Bronzes | Nigerian Curriculum | Lite Tech Solutions Limited" },
  ],
  "How British rule began": [
    { youtube_id: "G9nLk5hOeFo", title: "What Britain Did to Nigeria! | HistoryVille" },
  ],
  "Colonial administration and indirect rule": [
    { youtube_id: "PlRvXgwaNEI", title: "Lugard's Indirect Rule in Nigeria Explained | HistoryVille" },
  ],
  "The amalgamation of 1914": [
    { youtube_id: "kzEOdatpL4U", title: "The 1914 Amalgamation of Nigeria by Lord Lugard | HistoryVille" },
  ],
  "Nationalism, parties and independence": [
    { youtube_id: "G_zy5UFa5Lg", title: "Nigeria at 65: The Complete History of Its Independence | HistoryVille" },
  ],
  "Military rule in Nigeria": [
    { youtube_id: "4Wh8EkE0vDg", title: "All Military Coups in Nigeria | Back in History" },
  ],
  "The Nigerian Civil War": [
    { youtube_id: "7JCvIvb8PpY", title: "An Honest Explanation of the Nigerian Civil War | The Biafran Story | NewAfrica" },
  ],
  "Indigenous trade and markets": [
    { youtube_id: "pbVMUiyinFo", title: "The Trans-Saharan Trade Routes: Gold, Salt, and Empire | Africa’s Forgotten Global Powerhouse | ECHOES OF AFRICAN HISTORY" },
  ],
  "Apprenticeship, skills and self-reliance": [
    { youtube_id: "2fXwG53KWe0", title: "Igba-Boi: The Igbo Apprenticeship System | Tekedia" },
    { youtube_id: "zwhRp8sIXYQ", title: "IGBA BOI | The Apprenticeship That Builds Men | Learn Igbo TV" },
  ],
  "What law is and how it is classified": [
    { youtube_id: "dpfAcwrY6Dg", title: "Understanding the Classification of Law | Complete Guide for Year 1 Law Students | TheProfessorr" },
  ],
  "The judiciary": [
    { youtube_id: "7Vx7aVK_Qi4", title: "Hierarchy of Courts in Nigeria Explained | Nigerian Court System | Legal method - system | KING'S ADVOCATE NETWORK" },
  ],
  "Your fundamental rights": [
    { youtube_id: "852UlylLhqM", title: "Fundamental Human Rights in the Nigerian Constitution | You & The Law" },
  ],
  "How citizenship is acquired": [
    { youtube_id: "-Vl4xKA_34Y", title: "Citizenship Explained: Birth, Registration & Naturalisation | SS1 Civic Education (WAEC) | SS Academy World" },
  ],
  "Civic duties and responsibilities": [
    { youtube_id: "PUxdVlWY4y4", title: "Duties And Obligations Of A Citizen | Civic Education | SS 2 | Afrilearn Education" },
  ],
  "Indigenous languages": [
    { youtube_id: "1C8yFAqK42o", title: "Every African Language Family Explained in 8 minutes | Truth2explain" },
  ],
  "Cultism, kidnapping and other social vices": [
    { youtube_id: "etjePiMnFxw", title: "Cultism | Civic Education SS1| JLD i-Academy | JLD I-ACADEMY" },
  ],
  "The 3Rs after the civil war": [
    { youtube_id: "iE3pPawvigA", title: "Nigeria's 3 Rs After Biafra | Reconciliation, Reconstruction & Rehabilitation #BiafraHistory #biafra | Rising History" },
    { youtube_id: "LlzZvcwV1zM", title: "Nigeria After the Civil War: Did Gowon's Reconciliation Work? | Under Their Rule" },
  ],
  "From Operation Feed the Nation to the NOA": [
    { youtube_id: "UnvFAj991Uw", title: "The ENTIRE War against Indiscipline explained in 5 minutes. | KNOW YOUR HISTORY" },
  ],
  "Nigeria today: society, politics and culture": [
    { youtube_id: "JFMPovRfAFw", title: "SS 2 History - 1999 Constitution and Fourth Republic | Nigerian Curriculum | Lite Tech Solutions Limited" },
    { youtube_id: "hBnpVelp-wk", title: "After Abacha’s Death: How Nigeria Returned to Democracy in 1999 | HistoryVille" },
  ],
  "History and scope of microbiology": [
    { youtube_id: "T-K_pmEOZuQ", title: "History of Microbiology: Microbiology for Pre-Med / Nursing Students | @LevelUpRN | Level Up RN" },
  ],
  "Prokaryotes, eukaryotes and archaea": [
    { youtube_id: "Pxujitlv8wc", title: "Prokaryotic vs. Eukaryotic Cells (Updated) | Amoeba Sisters" },
    { youtube_id: "73c1RIqi0uw", title: "Difference between Bacteria and Archaea | MooMooMath and Science" },
  ],
  "Structure of the bacterial cell": [
    { youtube_id: "b15Hy3jCPDs", title: "Bacterial Structure and Functions | Osmosis from Elsevier" },
  ],
  "Microscopes and staining": [
    { youtube_id: "dSe_0JIX0MQ", title: "Microscope and Staining Techniques (Intro to Microbiology Series) | Dr. Vanessa" },
    { youtube_id: "AZS2wb7pMo4", title: "Gram Staining Procedure Animation Microbiology - Principle, Procedure, Interpretation | USMLE Step 1 | Dr.G Bhanu Prakash Animated Medical Videos" },
  ],
  "Laboratory equipment and safety": [
    { youtube_id: "55EBlnDMr4M", title: "Laboratory Safety & Standard Precautions Explained | Microbiology | ParamedIQ | ParamedIQ" },
    { youtube_id: "X8dhl28JfkI", title: "Microbiology lab equipment | Part 1 of 3 | Basic lab equipment | Basic and general use | Microbiologist and Microbiology" },
  ],
  "Culture media, isolation and identification": [
    { youtube_id: "9cy9VqVUODo", title: "Bacterial culture media |classification and types of bacterial media | enriched & differential media | Animated biology With arpan" },
  ],
  "Nutrition and growth of microorganisms": [
    { youtube_id: "8qxDRbUV6uE", title: "Microbial Nutrition and Growth | Intro to Microbiology Series | Dr. Vanessa" },
  ],
  "Sterilisation and disinfection": [
    { youtube_id: "w-k-HkJVha4", title: "Sterilization and Disinfection | Clinical Lab Science Videos" },
  ],
  "Antimicrobials and sensitivity testing": [
    { youtube_id: "kqzwvh91U8g", title: "Antimicrobial Susceptibility Testing (AST) Microbiology, Kirby Bauer Disk Diffusion Method Explained | MedLive By Dr. Priyanka" },
  ],
  "Fungi: yeasts and moulds": [
    { youtube_id: "0HK8y6k2j94", title: "Introduction to Fungi | ATP" },
  ],
  "Variation and heredity in microbes": [
    { youtube_id: "Y1LKHx_GrsY", title: "Bacterial DNA & Genetics: Crash Course Biology #38 | CrashCourse" },
  ],
  "Antigens, antibodies and serology": [
    { youtube_id: "GtezxqCqLt8", title: "Antigens vs Antibodies in under 2 mins! | Dr Matt & Dr Mike" },
    { youtube_id: "nP-HQPZ8-0I", title: "Blood Types (ABO and Rh) - Antigens and Antibodies | Siebert Science" },
  ],
  "Microbiology of water, air and soil": [
    { youtube_id: "cFaXu477fsU", title: "Microflora of Air, Soil & Water | Environmental Microbiology Explained | Mootechie | mootechie" },
    { youtube_id: "FAAzbZFVxJc", title: "Serial Dilutions | Microbiology | Microbiology Mantra" },
  ],
  "Microbiology of food and milk": [
    { youtube_id: "zatPn29fOgE", title: "Microbiology of Milk | Katherine Nellessen" },
    { youtube_id: "3P50Ypr5YHY", title: "Food Microbiology 101 | Safe Food Alliance" },
  ],
  "Domain, range and composite functions": [
    { youtube_id: "PNzHrPebKOw", title: "How To Find The Domain of a Composite Function | Precalculus | The Organic Chemistry Tutor" },
    { youtube_id: "ZFPkQkURSxk", title: "Composite Functions | The Organic Chemistry Tutor" },
  ],
  "Limits and one-sided limits": [
    { youtube_id: "ZPAHIQ3zmeE", title: "Calculus - One Sided Limits | Math Turtle" },
  ],
  "Differentiation from first principles": [
    { youtube_id: "-aTLjoDT1GQ", title: "Definition of the Derivative | The Organic Chemistry Tutor" },
  ],
  "Product and quotient rules": [
    { youtube_id: "V0xlG8gq7uc", title: "Derivative Rules in Minutes! | Power Rule, Product Rule, Quotient Rule & Chain Rule | Math Unlocked With Katrina" },
  ],
  "The chain rule": [
    { youtube_id: "HaHsqDjWMLU", title: "Chain Rule For Finding Derivatives | The Organic Chemistry Tutor" },
  ],
  "Trigonometric, exponential and logarithmic derivatives": [
    { youtube_id: "zmnh448y_ZU", title: "Derivatives of Exponential Functions & Logarithmic Differentiation Calculus lnx, e^2x, x^x, x^sinx | The Organic Chemistry Tutor" },
    { youtube_id: "MTNNJGcLZxo", title: "Differentiation of Trigonometric functions 1 | Excellence Academy" },
  ],
  "Tangents, normals and rates of change": [
    { youtube_id: "7EFYoQ6H7Tw", title: "Slope and Equation of Normal & Tangent Line of Curve at Given Point - Calculus Function & Graphs | The Organic Chemistry Tutor" },
  ],
  "Maxima, minima and curve sketching": [
    { youtube_id: "UaDS1pMgiGU", title: "Minima, Maxima and Curve Sketching - Application of Differentiation #applicationofdifferentiation | Excellence Academy" },
  ],
  "The integral as anti-derivative": [
    { youtube_id: "6WUjbJEeJwM", title: "Calculus 1 - Integration & Antiderivatives | The Organic Chemistry Tutor" },
  ],
  "Definite integrals": [
    { youtube_id: "Gc3QvUB0PkI", title: "Definite Integral | The Organic Chemistry Tutor" },
  ],
  "Substitution and integration by parts": [
    { youtube_id: "B0xdoXk5miA", title: "Integration by Substitution (Introduction) | Excellence Academy" },
    { youtube_id: "ONb3do9jwhA", title: "Integration by Parts | Excellence Academy" },
  ],
  "Reduction formulae and partial fractions": [
    { youtube_id: "LBZcfl97LwY", title: "Reduction Formulas For Integration | The Organic Chemistry Tutor" },
  ],
  "Areas between curves": [
    { youtube_id: "xec6HTcn2M8", title: "Finding the Area Between Two Curves by Integration | Professor Dave Explains" },
  ],
  "Volumes of revolution": [
    { youtube_id: "QLHJl2_aM5Q", title: "Calculating the Volume of a Solid of Revolution by Integration | Professor Dave Explains" },
  ],
  "Approximate integration: trapezium and Simpson's rules": [
    { youtube_id: "aY6Y66cc4rE", title: "Numerical Integration - Trapezoidal Rule & Simpson's Rule | The Organic Chemistry Tutor" },
  ],
  "Vectors in three dimensions": [
    { youtube_id: "LmC3AwbtJWU", title: "Vectors in Three Dimensions | Daniel Kopsas" },
  ],
  "Scalar product and angle between vectors": [
    { youtube_id: "JVeOIolcUnI", title: "VECTOR DOT PRODUCT | ANGLE BETWEEN TWO VECTORS | ELITE MATHS" },
  ],
  "Vector product": [
    { youtube_id: "pWbOisq1MJU", title: "Cross Product of Two Vectors Explained! | The Organic Chemistry Tutor" },
  ],
  "Distance, midpoint and gradient": [
    { youtube_id: "hw5U3TJha4U", title: "Coordinate Geometry (Distance, Midpoint, Gradient) Part 1 | Mathletic by Sadia" },
  ],
  "Equations of a straight line": [
    { youtube_id: "JaX_dIDUYBg", title: "How To Find The Equation of a Line From a Graph | Algebra | The Organic Chemistry Tutor" },
  ],
  "The equation of a circle": [
    { youtube_id: "u_39J-syjB0", title: "Graphing Circles and Writing Equations of Circles In Standard Form - Conic Sections | The Organic Chemistry Tutor" },
  ],
  "Tangents and normals to a circle": [
    { youtube_id: "zP_td3Fa5WM", title: "Equation of a Tangent and Normal to a Circle - Lesson 4 | SHS 1 ELECTIVE MATH | SkanCity Academy" },
  ],
  "The parabola": [
    { youtube_id: "KYgmOTLbuqE", title: "Finding The Focus and Directrix of a Parabola - Conic Sections | The Organic Chemistry Tutor" },
  ],
  "The ellipse and hyperbola": [
    { youtube_id: "OPSCKXXvWiM", title: "Writing Equations of Ellipses In Standard Form and Graphing Ellipses - Conic Sections | The Organic Chemistry Tutor" },
    { youtube_id: "EzIYY-ML1BI", title: "Ellipses Vs. Hyperbolas Similarities and Differences | Mario's Math Tutoring" },
  ],
  "Kinematics and projectiles": [
    { youtube_id: "aY8z2qO44WA", title: "Kinematics Part 3: Projectile Motion | Professor Dave Explains" },
  ],
  "Force, momentum and energy": [
    { youtube_id: "NIVNfI0RN2k", title: "Introduction to Momentum, Force, Newton's Second Law, Conservation of Linear Momentum, Physics | The Organic Chemistry Tutor" },
  ],
  "What nursing is": [
    { youtube_id: "d0K6EVB1KnU", title: "What do Nurses ACTUALLY do? Common Responsibilities | Lecturio Nursing School Tips | Lecturio Nursing" },
  ],
  "History of nursing and professional bodies": [
    { youtube_id: "B94Zf4Vye3Y", title: "Florence Nightingale: Changing the Field of Nursing - Fast Facts | History | HISTORY" },
    { youtube_id: "fa6x-7viOu0", title: "NURSING WAS NOT ALWAYS A RESPECTED PROFESSION! | A BRIEF HISTORY OF NURSING | NurseMasterCharlie RN" },
  ],
  "Health and illness": [
    { youtube_id: "OkoZJ6NehIo", title: "Chapter 02 Concepts of Health, Illness, Stress, and Health Promotion | Donna Sadler" },
  ],
  "The health care delivery system": [
    { youtube_id: "d3lem6X1p7A", title: "NUR100 Chapter 2 The Health Care Delivery System | LaReine Smith" },
  ],
  "The nursing process: assessment and diagnosis": [
    { youtube_id: "bRp2L0N7ppI", title: "ADPIE Nursing Process Fundamentals | 5 Steps Made Simple | SimpleNursing" },
    { youtube_id: "hcpug-GcikI", title: "Nursing Process - Problem Identification/Nursing Diagnosis | Nursing School Explained" },
  ],
  "Planning, implementation and evaluation": [
    { youtube_id: "uWBUEJHA_b0", title: "The Nursing Process 2: Outcomes, Prioritizing, Planning, Implementation and Evaluation | Bright Beats Nursing" },
  ],
  "Nursing theories and models": [
    { youtube_id: "Lr5LqzXpXnU", title: "Nursing Theories and Models | 𝒩𝓊𝓇𝓈𝒾𝓃𝑔 𝑀𝒶𝒹𝑒 𝐸𝒶𝓈𝓎 𝒷𝓎 𝒮𝓇𝑒𝑒" },
  ],
  "Values, ethics and the law": [
    { youtube_id: "CGvjk7hgASQ", title: "Nursing Profession and Ethics - Fundamentals of Nursing | @LevelUpRN | Level Up RN" },
  ],
  "Safety, comfort and hygiene": [
    { youtube_id: "CyczQoe3MiQ", title: "How to Give a Bed Bath (nursing patient care skills) (Nursing Skills) | NURSINGcom" },
  ],
  "Feeding and elimination": [
    { youtube_id: "dd7uspDfsP4", title: "Nutrition, Hydration, & elimination - Fundamentals of Nursing course | Easy Nursing School & NCLEX | Bullet Point Nursing Inc." },
  ],
  "Vital signs": [
    { youtube_id: "gUWJ-6nL5-8", title: "Vital Signs Nursing: Respiratory Rate, Pulse, Blood Pressure, Temperature, Pain, Oxygen | RegisteredNurseRN" },
  ],
  "What developmental psychology studies": [
    { youtube_id: "JSTPYv2HKFc", title: "Developmental Psychology: Why Should I Care? | University of Michigan-Dearborn" },
    { youtube_id: "eJTIo_MhG3M", title: "Introduction to Developmental Psychology: Piaget’s Stages | Professor Dave Explains" },
  ],
  "Principles of growth and development": [
    { youtube_id: "G3Wes0C92lY", title: "Principles of Growth and Development | RR NURSING ZONE" },
  ],
  "Before birth and infancy": [
    { youtube_id: "t_1RIj-UXMk", title: "Prenatal Development | 5-Minute Psych" },
    { youtube_id: "jmQBIcOBsh4", title: "Prenatal Development (Intro Psych Tutorial #172) | PsychExamReview" },
  ],
  "Childhood": [
    { youtube_id: "AMon8YicTFY", title: "Lifespan Development: Physical and Cognitive Development in Early Childhood | Understanding Psychology with Dr. Daniel Kaplin" },
    { youtube_id: "iQj33CgVBQQ", title: "9.1 Physical & Cognitive Development in Middle Childhood | Professor Galvan" },
  ],
  "Adolescence": [
    { youtube_id: "DWKWjpVsGng", title: "Physical development in adolescence | Behavior | MCAT | Khan Academy | khanacademymedicine" },
    { youtube_id: "z3MnsnOx8NM", title: "Adolescence: Intro Psychology, Development #7 | Sea Lab Psychology" },
  ],
  "Adulthood and old age": [
    { youtube_id: "zPpbzKoYZ4M", title: "Growth and Development of Adolescents, Young Adults, Middle Adults, and Mature Adults | Lecturio Nursing" },
    { youtube_id: "C0yqD9pFQho", title: "Adulthood and Aging [AP Psychology Unit 6 Topic 5] (6.5) | Mr. Sinn" },
  ],
  "Erikson's psychosocial stages": [
    { youtube_id: "aYCBdZLCDBQ", title: "Erikson’s 8 Stages of Psychosocial Development Explained | Sprouts" },
  ],
  "Cognitive and moral development": [
    { youtube_id: "IhcgYgx7aAA", title: "Piaget's Theory of Cognitive Development | Sprouts" },
    { youtube_id: "bounwXLkme4", title: "Kohlberg’s 6 Stages of Moral Development | Sprouts" },
  ],
  "Theories of learning": [
    { youtube_id: "XHIhkM1cAv4", title: "Social Learning Theory: Bandura’s Bobo Beatdown Experiments | Sprouts" },
  ],
  "Intelligence and individual differences": [
    { youtube_id: "IVEtnO8DpyY", title: "6 Major Theories of Intelligence Explained 🔥 | Spearman, Gardner, Sternberg, CHC & More | Psychology | THE ASCENT MIND" },
  ],
  "Environment, attitudes and health behaviour": [
    { youtube_id: "x3HWdZ4w3sY", title: "Health Belief and Transtheoretical Models - Fundamentals of Nursing | @LevelUpRN | Level Up RN" },
  ],
  "Illness and coping across ages": [
    { youtube_id: "1nhFacyNwLk", title: "The Hospitalized Child in Nursing | Nexus Nursing Institute" },
  ],
  "What health means": [
    { youtube_id: "eBj4znrDTVE", title: "What is Health? WHO Definition & Dimensions Explained Simply - Concept of Health | AfroNurse Academy | AfroNurse Academy" },
  ],
  "Determinants of health": [
    { youtube_id: "8PH4JYfF4Ns", title: "What Makes Us Healthy? Understanding the Social Determinants of Health | Let's Learn Public Health" },
  ],
  "The concept and core values of public health": [
    { youtube_id: "Y6DPDC_Mf90", title: "What is Public Health? | Let's Learn Public Health" },
  ],
  "Levels of prevention": [
    { youtube_id: "fk8cqO4meKo", title: "An overview of the levels of disease prevention. | Let's Learn Public Health" },
  ],
  "History of public health": [
    { youtube_id: "Wddeu9unc3c", title: "Introduction and History of Public health | Bliss Moyo" },
    { youtube_id: "EW78MCiqJ8g", title: "History of Public Health - JHSPH Online MPH & JHU History of Medicine Online Program | JHU Online Program in the History of Medicine" },
  ],
  "Branches of public health": [
    { youtube_id: "e6gsk6zGwqk", title: "Public Health Characteristics, Disciplines, & Directions | Alexis Koskan" },
    { youtube_id: "13g6FKSKIv0", title: "Disciplines of Public Health | Public Health Explained" },
  ],
  "Structure of the Nigerian health system": [
    { youtube_id: "6yWTLs0bCDY", title: "Nigerian Health System Explained | Structure, Governance & Healthcare. PT2. | Dr. Henry Aisagbonhi" },
  ],
  "Health agencies and National Health Policy": [
    { youtube_id: "6yWTLs0bCDY", title: "Nigerian Health System Explained | Structure, Governance & Healthcare. PT2. | Dr. Henry Aisagbonhi" },
  ],
  "Primary health care: origin and principles": [
    { youtube_id: "WGrpCFizRzY", title: "Primary Health Care Explained: Alma-Ata 1978, Principles & Ward Health System | Health Explained" },
  ],
  "Components and services of primary health care": [
    { youtube_id: "ffW-AhhXdyg", title: "PRIMARY HEALTH CARE – THE 8 ELEMENTS | Thomas Ng'ambwaRn" },
  ],
  "Community participation and the ward health system": [
    { youtube_id: "MEq8OAJIXrs", title: "PHC Approach of the Nigerian Health System Explained | Bottom-Up Approach, Prevention...explained | VOICES FROM THE FIELD" },
  ],
  "Planning and managing PHC programmes": [
    { youtube_id: "5YgdIRu1kvI", title: "HEALTHCARE PLANNING CYCLE| HEALTH SYSTEM MANAGEMENT| 7 KEY STEPS IN PLANNING | Ms Winnie Barawa" },
  ],
  "Financing, information, law and laboratories": [
    { youtube_id: "9yw405jE02k", title: "Health systems financing | Bliss Moyo" },
  ],
  "Scalars, vectors and adding vectors": [
    { youtube_id: "EwSHKuSxX_8", title: "Vectors - Basic Introduction - Physics | The Organic Chemistry Tutor" },
  ],
  "Components and unit vectors": [
    { youtube_id: "mf7Cw3_eRw4", title: "3.4 Components of a Vector and Unit Vectors (Intro to Physics) | Real Physics" },
  ],
  "Scalar and vector products": [
    { youtube_id: "0iNrGpwZwog", title: "The Vector Dot Product | Professor Dave Explains" },
    { youtube_id: "gPnWm-IXoAY", title: "The Vector Cross Product | Professor Dave Explains" },
  ],
  "Newton's three laws": [
    { youtube_id: "g550H4e5FCY", title: "Newton's Law of Motion - First, Second & Third - Physics | The Organic Chemistry Tutor" },
  ],
  "Drawing free-body diagrams and inclined planes": [
    { youtube_id: "52R61aSWHg0", title: "Free Body Diagrams - Tension, Friction, Inclined Planes, & Net Force | The Organic Chemistry Tutor" },
  ],
  "Work and kinetic energy": [
    { youtube_id: "MR8jQZLcHKM", title: "Work and Kinetic Energy - Physics | The Organic Chemistry Tutor" },
  ],
  "Potential energy, conservation and power": [
    { youtube_id: "N7DAqKuSCsk", title: "Conservative & Nonconservative Forces, Kinetic & Potential Energy, Mechanical Energy Conservation | The Organic Chemistry Tutor" },
    { youtube_id: "_DwG8fukuj4", title: "Conservation of Energy Physics Problems | The Organic Chemistry Tutor" },
  ],
  "Impulse and the force of impacts": [
    { youtube_id: "FYKoU0sb9ks", title: "Impulse and Momentum - Formulas and Equations - College Physics | The Organic Chemistry Tutor" },
  ],
  "Centre of mass": [
    { youtube_id: "2uszSnvzBEU", title: "Center of Mass Physics Problems - Basic Introduction | The Organic Chemistry Tutor" },
  ],
  "Uniform circular motion": [
    { youtube_id: "IawY86XveQE", title: "Uniform Circular Motion Formulas and Equations - College Physics | The Organic Chemistry Tutor" },
  ],
  "Torque and equilibrium": [
    { youtube_id: "jg4e8W44_E4", title: "Torque, Basic Introduction, Lever Arm, Moment of Force, Simple Machines & Mechanical Advantage | The Organic Chemistry Tutor" },
  ],
  "Moment of inertia and angular momentum": [
    { youtube_id: "WzjIMuf-yuo", title: "Angular Momentum - Basic Introduction, Torque, Inertia, Conservation of Angular Momentum | The Organic Chemistry Tutor" },
    { youtube_id: "Ic_wFYu8xVs", title: "Inertia - Basic Introduction, Torque, Angular Acceleration, Newton's Second Law, Rotational Motion | The Organic Chemistry Tutor" },
  ],
  "Newton's law of gravitation": [
    { youtube_id: "kxkFaBG6a-A", title: "Newton's Law of Universal Gravitation | Professor Dave Explains" },
  ],
  "Orbits, escape velocity and Kepler's laws": [
    { youtube_id: "NoVCtNvRtRI", title: "Escape Velocity | The Organic Chemistry Tutor" },
  ],
  "Superposing Coulomb forces": [
    { youtube_id: "kCp5yYjo9zE", title: "Coulomb's Law - Net Electric Force & Point Charges | The Organic Chemistry Tutor" },
  ],
  "Electric flux and Gauss's law": [
    { youtube_id: "q1eor6oIuUo", title: "Electric Flux, Gauss's Law & Electric Fields, Through a Cube, Sphere, & Disk, Physics Problems | The Organic Chemistry Tutor" },
  ],
  "Electric potential and potential energy": [
    { youtube_id: "KoZ61FujkRk", title: "Electric Potential Energy | The Organic Chemistry Tutor" },
    { youtube_id: "LzKMQByFSLc", title: "Electric Potential | The Organic Chemistry Tutor" },
  ],
  "Current, resistance and resistivity": [
    { youtube_id: "PIJTu8z0-_U", title: "Resistivity and Resistance Formula, Conductivity, Temperature Coefficient, Physics Problems | The Organic Chemistry Tutor" },
  ],
  "Resistors in series and parallel": [
    { youtube_id: "dEuBykX5_B4", title: "Resistors In Series and Parallel Circuits - Keeping It Simple! | The Organic Chemistry Tutor" },
  ],
  "EMF, internal resistance and Kirchhoff's rules": [
    { youtube_id: "R1QN_0fcZ_8", title: "Internal Resistance of a Battery, EMF, Cell Terminal Voltage, Physics Problems | The Organic Chemistry Tutor" },
    { youtube_id: "6F_rmZ1nXFQ", title: "Kirchhoff's Voltage Law - KVL Circuits, Loop Rule & Ohm's Law - Series Circuits, Physics | The Organic Chemistry Tutor" },
  ],
  "Electrical energy and power": [
    { youtube_id: "43HjpDquTlU", title: "Electrical Energy & Power! Formulas & Billing (JAMB PHYSICS) | MaxChem5" },
  ],
  "Magnetic fields and the force on moving charges": [
    { youtube_id: "7MBawzone30", title: "Magnetic Force on a Moving Charge In a Magnetic Field | The Organic Chemistry Tutor" },
  ],
  "Force on conductors and the motor effect": [
    { youtube_id: "XWL8963-AuQ", title: "GCSE Physics - Motor Effect - How to Find Force Direction & Strength (2027/28 exams) | Cognito" },
  ],
  "Fields made by currents": [
    { youtube_id: "01bKoCktEPE", title: "Currents Produce Magnetic Fields | Physics with Professor Matt Anderson | M23-09 | Physics with Professor Matt Anderson" },
  ],
  "Faraday's and Lenz's laws": [
    { youtube_id: "LDOa7UdfcMQ", title: "Faraday's Law of Electromagnetic Induction, Magnetic Flux & Induced EMF - Physics & Electromagnetism | The Organic Chemistry Tutor" },
  ],
  "Transformers and power transmission": [
    { youtube_id: "GJm-FOMeG4E", title: "Transformers Physics Problems - Voltage, Current & Power Calculations - Electromagnetic Induction | The Organic Chemistry Tutor" },
  ],
  "Alternating current and reactance": [
    { youtube_id: "ZOn0L42cyFE", title: "Capacitive Reactance, Impedance, Power Factor, AC Circuits, Physics | The Organic Chemistry Tutor" },
    { youtube_id: "5uftqyvUKSc", title: "Inductive Reactance, Impedance, & Power Factor - AC Circuits - Physics | The Organic Chemistry Tutor" },
  ],
  "Capacitors in combination and stored energy": [
    { youtube_id: "fe1n5Uk-pc8", title: "JAMB/WAEC Physics 2027 EP 9 - Capacitors; Series, Parallel, Energy Stored + Likely Exam Questions | O3SCHOOLS" },
  ],
  "Parallel plates and dielectrics": [
    { youtube_id: "rkntp3_cZl4", title: "Dielectrics in capacitors | Circuits | Physics | Khan Academy | khanacademymedicine" },
  ],
  "Temperature and temperature scales": [
    { youtube_id: "4cM0ollAhKM", title: "Converting Between Temperature Scales (Celsius, Fahrenheit, and Kelvin) | Professor Dave Explains" },
    { youtube_id: "skDH-cj-QIs", title: "Temperature Conversion | How to convert Temperature Scales | JAMB Physics #jamb #physics #putme | Excellence Academy" },
  ],
  "Heat capacity, latent heat and expansion": [
    { youtube_id: "dxtz2POUTJE", title: "Latent Heat of Fusion and Vaporization, Specific Heat Capacity & Calorimetry - Physics | The Organic Chemistry Tutor" },
  ],
  "Transfer of heat: conduction, convection and radiation": [
    { youtube_id: "bRZwzy0xvhM", title: "Heat Transfer - Conduction, Convection, and Radiation | The Organic Chemistry Tutor" },
  ],
  "The first law of thermodynamics": [
    { youtube_id: "7Siv2NNCFag", title: "First Law of Thermodynamics, Basic Introduction, Physics Problems | The Organic Chemistry Tutor" },
  ],
  "Thermodynamic processes": [
    { youtube_id: "3QMfZZs-Vm0", title: "Thermodynamic Processes (Animation) | KINETIC SCHOOL" },
  ],
  "Heat engines, the second law and entropy": [
    { youtube_id: "X3cuxQEc2gs", title: "Heat Engines - 2nd Law of Thermodynamics | Thermodynamics | (Solved examples) | Question Solutions" },
    { youtube_id: "DWiCaDPM7Hk", title: "Second Law of Thermodynamics - Heat Energy, Entropy & Spontaneous Processes | The Organic Chemistry Tutor" },
  ],
  "Kinetic theory and mean free path": [
    { youtube_id: "eYmFB4S39Vc", title: "Mean free path | Kinetic theory | Grade 11 | Physics | Khan Academy | Khan Academy India - English" },
  ],
  "Elasticity: stress, strain and Young's modulus": [
    { youtube_id: "HALbtyDUjp0", title: "Elasticity & Hooke's Law - Intro to Young's Modulus, Stress & Strain, Elastic & Proportional Limit | The Organic Chemistry Tutor" },
  ],
  "Pressure in fluids and Pascal's principle": [
    { youtube_id: "MZ6GCH2nLy0", title: "Pascal's Principle, Hydraulic Lift System, Pascal's Law of Pressure, Fluid Mechanics Problems | The Organic Chemistry Tutor" },
  ],
  "Archimedes' principle and flotation": [
    { youtube_id: "_p-hwElkrlk", title: "Archimedes Principle | Manocha Academy" },
  ],
  "Continuity and Bernoulli's equation": [
    { youtube_id: "DW4rItB20h4", title: "Understanding Bernoulli's Equation | The Efficient Engineer" },
    { youtube_id: "DxX6XLEdcAw", title: "Continuity Equation, Volume Flow Rate & Mass Flow Rate Physics Problems | The Organic Chemistry Tutor" },
  ],
  "Surface tension and capillarity": [
    { youtube_id: "WBk7mGb7TKw", title: "Surface Tension of Water, Capillary Action, Cohesive and Adhesive Forces - Work & Potential Energy | The Organic Chemistry Tutor" },
  ],
  "What happens in a practical class": [
    { youtube_id: "WfgvCwuPPZE", title: "Practical 1 - Introduction to Laboratory Safety (Group 5) | Nurul Ain" },
    { youtube_id: "XnLlGpWpDgw", title: "BASIC PHYSICS LABORATORY RULES | Shule Moja" },
  ],
  "Quantities, units and prefixes": [
    { youtube_id: "9EHlO2-6ijY", title: "Prefixes and Scientific Notation | Physics - Basics | Physics Lab" },
  ],
  "Choosing an instrument for length": [
    { youtube_id: "s3j66-YsH7M", title: "JAMB 2027 PHYSICS 🔥 MEASUREMENT OF LENGTH | METER RULE, VERNIER CALIPER & MICROMETER | D'H2O SPIRIT" },
  ],
  "Measuring mass, time and temperature": [
    { youtube_id: "jVLaeiUKpk4", title: "Measurement Of Mass, Length And Time (SS 1, JAMB Tutorial, WAEC, NECO, Post-UTME, NABTEB) | Klacify Academy" },
  ],
  "How wrong can a reading be?": [
    { youtube_id: "Chi-ju6ityc", title: "A Level Physics Revision: All of Uncertainties (in under 11 minutes!) | ZPhysics" },
  ],
  "Your first graph": [
    { youtube_id: "K-Ix3gWBGsc", title: "Practical Physics (PHY 107): How to Plot a Graph Within 5 Minutes | GMAETS —41" },
    { youtube_id: "6OyDBEpyGvE", title: "How to Plot a Physics Graph | Line of Best Fit, Slope & Graph Analysis | Alpha Beta Tutorials" },
  ],
  "Friction between two surfaces": [
    { youtube_id: "qwKUb_fN-Go", title: "Class 11 Coefficient of friction using an inclined plane physics practical experiment | ALL ABOUT SCIENCE" },
    { youtube_id: "gt8mr6pFSFE", title: "Measuring the Static Coefficient of Friction - Mini Lab Activity | JEMdevelopers" },
  ],
  "Acceleration and free fall": [
    { youtube_id: "fcT_zUb3wis", title: "A-level Physics Core Practical: Finding a value for g using a free fall method | NUSTEM" },
  ],
  "Centre of gravity and balance": [
    { youtube_id: "9AANAbENkYs", title: "Centre of Gravity of Irregular shaped Lamina | Circle Academy Lahore Iftikhar ul Hassan" },
  ],
  "Stretching a wire: Young's modulus": [
    { youtube_id: "Eqjfw56tV1Q", title: "Young Modulus - Physics A-level Required Practical | Malmesbury Education" },
  ],
  "The loaded metre rule": [
    { youtube_id: "DO0p8w8E9CA", title: "WASSCE 2022 PHYSICS PRACTICAL - CANTILEVER | Alpha Beta Tutorials" },
    { youtube_id: "81jc7F2lSh4", title: "LOADED CANTILEVER//LIVE PRACTICAL DEMONSTRATION//EXPERIMENT M6 | GMAETS —41" },
  ],
  "Heat capacity by the method of mixtures": [
    { youtube_id: "DPoJjXusPLE", title: "Experiment to Determine the Specific Heat Capacity of a Solid by the Method of Mixtures | Alpha Beta Tutorials" },
  ],
  "Cooling curves": [
    { youtube_id: "IC3ep0UExNA", title: "Cooling Curve of a liquid experiment - F-J's Physics - Corona Busters | Anthony Francis-Jones" },
  ],
  "Surface tension by capillary rise": [
    { youtube_id: "Cn9TK_ZtZeM", title: "Surface Tension - MeitY OLabs | amritacreate" },
  ],
  "Refraction through a glass block": [
    { youtube_id: "GdndqRYk-Zs", title: "WASSCE 2024/2022 PHYSICS PRACTICAL - REFRACTION THROUGH GLASS PRISM | Alpha Beta Tutorials" },
    { youtube_id: "NPuu1xleDQE", title: "PRACTICAL: Experiment on light refraction with a glass block and optical pins - Physics Rox | Physics Rox by Ms Hoo" },
  ],
  "Focal length of a converging lens": [
    { youtube_id: "YAdahgJykCU", title: "EXPERIMENT TO DETERMINE THE FOCAL LENGTH OF A CONVERGING LENS - PHYSICS PRACTICAL | Alpha Beta Tutorials" },
  ],
  "Speed of sound with a resonance tube": [
    { youtube_id: "faelk7eH02U", title: "Determination Of Velocity Of Sound In Air Using Resonance Tube | PHYSICS | EZEANYA Chetanna Emmanuel" },
  ],
  "Reading electrical meters": [
    { youtube_id: "Ex5z-xVeF98", title: "How to find Ammeter and Voltmeter reading | How are ammeter and voltmeter connected-Kisembo Academy | Kisembo Physics And Math" },
  ],
  "The oscilloscope": [
    { youtube_id: "lSHAE_Y6snc", title: "Oscilloscope Tutorial (Basics 101) | TheGeekPub" },
    { youtube_id: "4RhxS1x18Ss", title: "Oscilloscope - PERIOD 👉 FREQUENCY - sinewave AC voltage Hertz - Electricity - PCCL | PCCL Physique Chimie Collège Lycée" },
  ],
  "Before you start: planning and safety": [
    { youtube_id: "YpPaC7gWPyY", title: "How to plan an investigation IGCSE Physics paper 6 revision, tips and tricks | IGCSE Matrix" },
  ],
  "Vernier caliper and micrometer": [
    { youtube_id: "PoOnQL52mvc", title: "How to read a micrometer screw gauge. | HighMark Mp tutor" },
  ],
  "Tables and significant figures": [
    { youtube_id: "l2yuDvwYq5g", title: "Significant Figures - A Fast Review! | The Organic Chemistry Tutor" },
  ],
  "Random and systematic errors": [
    { youtube_id: "huDRfgbc1HA", title: "Random and systematic error explained: from fizzics.org | Fizzics Organisation" },
    { youtube_id: "DBDl6OOxyck", title: "GCSE Science Revision \"Systematic Errors\" | Freesciencelessons" },
  ],
  "Uncertainty and percentage error": [
    { youtube_id: "b881nOem4vg", title: "Percent Uncertainty In Measurement | The Organic Chemistry Tutor" },
  ],
  "Combining uncertainties": [
    { youtube_id: "boOBAMdwqQE", title: "Combining Uncertainties - WORKED EXAMPLE - A Level Physics | Physics Online" },
  ],
  "Plotting a graph": [
    { youtube_id: "pauSIqduXzs", title: "HOW TO PLOT A GRAPH IN PHYSICS PRACTICAL | Alpha Beta Tutorials" },
  ],
  "Gradient, intercept and area": [
    { youtube_id: "rsQJfOCWDTU", title: "University practical physics (determination of slope and intercept from equations) | Authority Educational Consult" },
  ],
  "Turning curves into straight lines": [
    { youtube_id: "HdtZnthhc38", title: "Linearizing graphs to establish relationships between variables | PhysicsHigh" },
  ],
  "The simple pendulum: finding g": [
    { youtube_id: "uS8bxBi4TSQ", title: "WASSCE PHYSICS PRACTICAL - SIMPLE PENDULUM | Alpha Beta Tutorials" },
  ],
  "Springs and Hooke's law": [
    { youtube_id: "E3GIQkAYiKQ", title: "Hooke's Law: GCSE Practical Demonstration and Analysis | Science4Breakfast" },
  ],
  "Density, moments and viscosity": [
    { youtube_id: "8YSHbxoCRPo", title: "Viscosity of a Liquid (Extension) - OCR PAG 1.2 PRACTICAL - A Level Physics | Physics Online" },
    { youtube_id: "Uv8LzlaYCnc", title: "How a falling ball measures viscosity | A-level Physics | InkLearning" },
  ],
  "Ohm's law and resistivity": [
    { youtube_id: "gtpPsyQ7dD4", title: "Measuring the Resistivity of a Wire - PRACTICAL - A Level Physics | Physics Online" },
  ],
  "Cells, metre bridge and potentiometer": [
    { youtube_id: "gjoOBo7fhVU", title: "POTENTIOMETER, WHEATSTONE BRIDGE AND METER BRIDGE ( Explained)|Physics With Ben | Physics With Ben." },
  ],
  "Capacitor discharge": [
    { youtube_id: "J4swp-cm9Qk", title: "A-level Physics Core Practical: Capacitor Discharge | NUSTEM" },
    { youtube_id: "h1ibhVpPow4", title: "A Level Physics: Capacitor Discharge Experiment | ZPhysics" },
  ],
  "Modelling radioactive decay": [
    { youtube_id: "SU_Us8-oHXg", title: "Simulating radioactive decay using a set of dice | Simon Lloyd" },
  ],
  "Drawing a conclusion": [
    { youtube_id: "fT_Vt0w5Ic4", title: "Lab report conclusion sections | Swanson Does Science" },
  ],
  "Writing the practical report": [
    { youtube_id: "CNlzC35l2KQ", title: "1.1 How to write a lab report | Physics In Five" },
  ],
  "What physiology studies and homeostasis": [
    { youtube_id: "Iz0Q9nTZCw4", title: "Homeostasis and Negative/Positive Feedback | Amoeba Sisters" },
    { youtube_id: "UHOBCXUir4k", title: "Physiology Chapter 1 | Introduction to Physiology & Homeostasis Explained | MedicoMedics" },
  ],
  "Body fluid compartments": [
    { youtube_id: "v3BTWpNTyLU", title: "Body Fluid Compartments | ICF | ECF | General Physiology | Byte Size Med" },
  ],
  "The cell and its organelles": [
    { youtube_id: "LiR0wNi1JHg", title: "Cell Organelles - Explained in a way that finally makes sense! | Siebert Science" },
  ],
  "Structure of the cell membrane": [
    { youtube_id: "SsFqmYATM3k", title: "Cell Membrane Structure & Functions || Membrane Lipids, Membrane Proteins and Carbohydrates | Nonstop Neuron" },
  ],
  "Diffusion and osmosis": [
    { youtube_id: "hsG2IzLGotY", title: "Cell Membrane Transport (Passive & Active) Diffusion, Osmosis, Hydrostatic Oncotic Pressure Colloid | RegisteredNurseRN" },
    { youtube_id: "aubZU0iWtgI", title: "Diffusion and osmosis | Membranes and transport | Biology | Khan Academy | Khan Academy" },
  ],
  "Active transport and vesicular transport": [
    { youtube_id: "EVJSZcRWEPI", title: "Sodium Potassium Pump - Active Transport | The Organic Chemistry Tutor" },
  ],
  "Composition and functions of blood": [
    { youtube_id: "yj7bfZKlIp8", title: "The Composition and Function of Blood | Professor Dave Explains" },
  ],
  "Red blood cells and haemoglobin": [
    { youtube_id: "MWv0vRewgoA", title: "Red Blood Cell Structure and Function | Anatomy and Physiology | Interactive Biology" },
  ],
  "Making and destroying red cells": [
    { youtube_id: "cATQFej6oAc", title: "Haematology - Red Blood Cell Life Cycle | Armando Hasudungan" },
  ],
  "Anaemia": [
    { youtube_id: "Vh1LZlLCfkU", title: "Anaemia (anemia) - classification (microcytic, normocytic and macrocytic) and pathophysiology | Armando Hasudungan" },
  ],
  "White blood cells": [
    { youtube_id: "MHdVJZUfeR4", title: "White Blood Cells Introduction (aka Leukocytes) | How they Work | Interactive Biology" },
  ],
  "Platelets and haemostasis": [
    { youtube_id: "ZcoEajlESiI", title: "Blood Clotting (Hemostasis) | Dr Matt & Dr Mike" },
    { youtube_id: "8FTuOjO7j-s", title: "Hemostasis and the Clotting Cascade (Why Vitamin K & Calcium are important!) | Dr Matt & Dr Mike" },
  ],
  "Blood clotting and fibrinolysis": [
    { youtube_id: "buqYpkR5hKc", title: "Coagulation Cascade and Fibrinolysis - clotting factors, regulation and control mechanism | Armando Hasudungan" },
  ],
  "ABO and Rhesus blood groups": [
    { youtube_id: "nP-HQPZ8-0I", title: "Blood Types (ABO and Rh) - Antigens and Antibodies | Siebert Science" },
  ],
  "Introduction to immunity": [
    { youtube_id: "gR84OJ_EGxk", title: "Introduction to the immune system | Osmosis from Elsevier" },
  ],
  "Meaning and history of tort": [
    { youtube_id: "KolPwcHLBoY", title: "Law of tort 1. History of tort simplified. | Voices of the Bar" },
  ],
  "Aims and interests protected": [
    { youtube_id: "RXMXRwciCkI", title: "015 What is the purpose of the Law of Torts, and what does it seek to protect | Tort Law | BA LLB | Kaizer Mehta" },
  ],
  "Elements of tortious liability": [
    { youtube_id: "RfCO6JpNxuw", title: "Introduction to the Law of Tort | The Law Academy" },
  ],
  "Assault and battery": [
    { youtube_id: "AkyZ5xx6k6k", title: "Intentional Torts: Assault and Battery | Publius No.86" },
  ],
  "False imprisonment": [
    { youtube_id: "iQbf5M27aeM", title: "Law of Tort Episode 4: False Imprisonment | The Law GH" },
  ],
  "Intentional harm: Wilkinson v Downton": [
    { youtube_id: "SECeMOsFLi8", title: "Law of Tort episode 6: Wilkinson V Downton | The Law GH" },
  ],
  "Trespass to land": [
    { youtube_id: "Vo2rOuq_mPI", title: "Law of Tort Episode 7: Trespass to Land | The Law GH" },
  ],
  "Trespass to goods": [
    { youtube_id: "fId_xxS_OJ0", title: "TRESPASS TO GOODS .TORT LAW 1. | THE LEGAL CHARITY" },
  ],
  "Conversion and detinue": [
    { youtube_id: "3VFvA2ka3qA", title: "CONVERSION AND DETINUE DIFFERENTIATED. TRESSPASS TO GOODS .TORT LAW 1. | THE LEGAL CHARITY" },
  ],
  "Negligence and the duty of care": [
    { youtube_id: "Kpmyupo4RD0", title: "Introduction to Negligence | Law of Tort | The Law Academy" },
  ],
  "Breach and the standard of care": [
    { youtube_id: "rtXnhoG4ius", title: "The Standard of Care | The Law of Tort | The Law Academy" },
  ],
  "Proof of negligence and res ipsa loquitur": [
    { youtube_id: "ZfI1l5e2ug8", title: "Negligence in Tort Law: Res Ipsa Loquitur and Negligence Per Se | LawShelf" },
  ],
  "Causation and remoteness of damage": [
    { youtube_id: "0JOGfhBwjVg", title: "Law of torts 2. Causation and remoteness. | Voices of the Bar" },
  ],
  "Nervous shock, contributory negligence and damages": [
    { youtube_id: "segdhHqKjgw", title: "Contributory negligence | The Law Teacher" },
  ],
  "Occupiers' liability": [
    { youtube_id: "E2wddtRQsA0", title: "Occupiers' Liability | BAR TALK WITH OLA!" },
  ],
  "Purpose of criminal law and the idea of a crime": [
    { youtube_id: "aWhYe5PHWZg", title: "Nature of Crime & Criminal Law Explained | Criminal Law Lecture for Law Students | KING'S ADVOCATE NETWORK" },
    { youtube_id: "j6W0DxGQzeU", title: "The purpose of criminal law | Mutyaba Conrad" },
  ],
  "History and sources of Nigerian criminal law": [
    { youtube_id: "rnLyEK1Ted0", title: "HISTORY OF THE NIGERIA CRIMINAL LAW | ABOLITION OF UNWRITTEN CUSTOMARY LAW | Japheth Okaka" },
  ],
  "Fundamental principles and constitutional safeguards": [
    { youtube_id: "0hWf5txKneo", title: "The Burden of Proof | Criminal Law | The Law Academy" },
    { youtube_id: "lLSxE3cfdW4", title: "The Principle of Legality: Nullum Crimen Sine Lege — Criminal Law I (UNAM LLB) | Unit 4 | Namibian Law Explained" },
  ],
  "Classification of offences": [
    { youtube_id: "Ris_iEtnFjU", title: "CLASSIFICATION OF OFFENCES | Japheth Okaka" },
  ],
  "Actus reus: conduct, omissions and causation": [
    { youtube_id: "6teiGAJSoL8", title: "Actus Reus Explained: Conduct, Omissions & Causation | SQE & PGDL Criminal Law | LexIntellect" },
  ],
  "Mens rea: intention, recklessness and negligence": [
    { youtube_id: "eWs1Cm45buQ", title: "Mens Rea Explained | Intention, Recklessness & Negligence Simplified | CLPS Criminal Law Lecture | Centre For Legal & Professional Studies" },
  ],
  "Strict liability": [
    { youtube_id: "3ZMH-_0OGCs", title: "Strict Liability | Criminal Law | The Law Academy" },
  ],
  "General principles of responsibility: accident and mistake": [
    { youtube_id: "M-NnpoJo2WY", title: "SECTION 24 CRIMINAL CODE EXPLAINED | Involuntary Acts, Accident & Exceptions | KING'S ADVOCATE NETWORK" },
  ],
  "Infancy, insanity and intoxication": [
    { youtube_id: "BlA0mQZI4c8", title: "M’Naghten’s Case Explained: The Insanity Defence | JurisPediaCases" },
  ],
  "Compulsion, self-defence and provocation": [
    { youtube_id: "acYqNlQ2ht0", title: "Criminal Law - Self Defence | William Pattinson" },
  ],
  "Parties to an offence": [
    { youtube_id: "vY4lUzJolf8", title: "PARTIES TO OFFENCES- CRIMINAL LAW IN NIGERIA | Ori David Consult" },
  ],
  "Corporate criminal liability": [
    { youtube_id: "yyVm1Mqs2NM", title: "CORPORATE CRIMINAL LIABILITY (Criminal Law) | LSA Academy" },
  ],
  "Homicide: unlawful killing, murder and manslaughter": [
    { youtube_id: "krclyli0vNk", title: "Murder and Manslaughter | Criminal Law Full Lecture | The Business Academy" },
  ],
  "Assault, wounding and grievous harm": [
    { youtube_id: "OotrAy9TXAg", title: "Law - Section 20 wounding and grievous bodily harm | TimmyMac Law & Politics" },
  ],
  "Sexual and other serious offences against the person": [
    { youtube_id: "IYWh6g2Xj8k", title: "\"Consent Can Be Withdrawn\": The Legal Truth About Rape in Nigeria | You & The Law | Ogtv Abeokuta" },
  ],
  "Safety and good practice in the biochemistry practical": [
    { youtube_id: "_X6cCpONibE", title: "General Safety in Laboratory | Workplace Safety and Health Council" },
  ],
  "Measuring volumes with pipettes and micropipettes": [
    { youtube_id: "BNCu1Nk8CdA", title: "Using a micropipette - Proper technique" },
  ],
  "Preparing solutions and dilutions": [
    { youtube_id: "MG86IFZi_XM", title: "How to Dilute a Solution | Carolina Science" },
  ],
  "Using a pH meter and preparing a buffer": [
    { youtube_id: "jdmHjFp_35I", title: "Acid-Base Equilibria and Buffer Solutions | Professor Dave Explains" },
  ],
  "Colorimetry and the Beer-Lambert law": [
    { youtube_id: "rllHziqWlgU", title: "Beer Lambert's Law, Absorbance & Transmittance - Spectrophotometry, Basic Introduction" },
  ],
  "Standard curves and protein estimation": [
    { youtube_id: "Ool9Vair-O0", title: "BSA Protein Standard Curve - Bradford Assay" },
  ],
  "General and reducing tests for sugars": [
    { youtube_id: "5BkPVT1-nwc", title: "A-level BIOCHEMICAL TESTS- test for starch, reducing sugars, non-reducing sugars, proteins, lipids | Miss Estruch Biology" },
  ],
  "Tests that tell carbohydrates apart": [
    { youtube_id: "6J2i5amtpcs", title: "Carbohydrates lab tests : Molich , Iodine , Fehling , Benedict , Barfoed , seliwanoff" },
  ],
  "Tests and chemical constants of lipids": [
    { youtube_id: "fju6l4nrhks", title: "Fats and Oils: Saponification Value, Iodine Value" },
  ],
  "Colour tests for amino acids and proteins": [
    { youtube_id: "wmhmAESv72E", title: "Qualitative Analysis of Amino Acids - Amrita University | Amrita Vlab" },
  ],
  "Precipitation and denaturation of proteins": [
    { youtube_id: "AmMzLI0YVck", title: "Protein Precipitation (UPDATED)" },
  ],
  "Extracting and testing nucleic acids": [
    { youtube_id: "VlG8OAac8WM", title: "How to extract DNA from fruit" },
  ],
  "Paper and thin layer chromatography": [
    { youtube_id: "ChWwcPh_lKw", title: "Paper chromatography: Separation and identification of amino acids" },
  ],
  "Electrophoresis and centrifugation": [
    { youtube_id: "lDWL_EEhReo", title: "Protein Isolation (Electrophoresis, Isoelectric Focusing, Chromatography) & Protein Analysis 🧐 🧪 | Medicosis Perfectionalis" },
  ],
  "Enzyme assays with salivary amylase": [
    { youtube_id: "1Fa2sSIt4_I", title: "Effect of temperature on digestion of starch by amylase" },
  ],
  "Objects, classes and the object-oriented approach": [
    { youtube_id: "m_MQYyJpIjg", title: "Fundamental Concepts of Object Oriented Programming | Computer Science Lessons" },
  ],
  "Abstraction and encapsulation": [
    { youtube_id: "eboNNUADeIc", title: "Java encapsulation | Bro Code" },
  ],
  "Inheritance and polymorphism": [
    { youtube_id: "jhDUxynEQRI", title: "Java Polymorphism Fully Explained In 7 Minutes | Coding with John" },
  ],
  "Why we model and the principles of modelling": [
    { youtube_id: "N2x0h4nX0Qo", title: "Unified Modelling Language and importance of modelling" },
  ],
  "The conceptual model of the UML": [
    { youtube_id: "kDYUoBFtDKU", title: "Let's Learn UML: UML Building Blocks - Things in UML" },
  ],
  "UML architecture and the development life cycle": [
    { youtube_id: "qbhR5Ke5-II", title: "Kruchten's 4+1 Architecture View Model" },
  ],
  "Problem statements and the software requirements specification": [
    { youtube_id: "5T9kbviwxcc", title: "What is a Software Requirements Specification (SRS)? With an Example | Modern Requirements" },
  ],
  "Use case diagrams": [
    { youtube_id: "4emxjxonNRI", title: "UML use case diagrams: Everything you need to know | Lucid Software" },
  ],
  "Use case descriptions": [
    { youtube_id: "vJTXBNfGvXg", title: "How to write a use case description" },
  ],
  "Class diagrams and relationships": [
    { youtube_id: "6XrL5jXmTwM", title: "UML class diagrams | Lucid Software" },
  ],
  "Activity diagrams": [
    { youtube_id: "F8nmfMsLaSI", title: "UML activity diagram tutorial | Lucid Software" },
  ],
  "Sequence and communication diagrams": [
    { youtube_id: "pCK6prSq8aw", title: "How to Make a UML Sequence Diagram" },
  ],
  "State machine diagrams": [
    { youtube_id: "4tLQ9CoR10g", title: "UML state machine diagram tutorial | Lucid Software" },
  ],
  "Layered architecture and package diagrams": [
    { youtube_id: "ZfdeN_62TsM", title: "The Separation of Concerns Principle - Software Architecture | The Software Mentor" },
  ],
  "Component and deployment diagrams": [
    { youtube_id: "LnBnH0Xw8dY", title: "UML deployment diagram tutorial | Lucid Software" },
  ],
  "CASE tools: a UML case study": [
    { youtube_id: "Pej1BR3DXg8", title: "Introduction to StarUML" },
  ],
  "Microeconomics and the economic problem": [
    { youtube_id: "1UxA6JzoT-4", title: "Microeconomics: Everything You Need to Know" },
  ],
  "Demand, supply and market equilibrium": [
    { youtube_id: "18FzvxpTdKg", title: "Supply, Demand, and Market Equilibrium |  Microeconomics with Michael" },
  ],
  "Shifts, curve shapes and partial equilibrium": [
    { youtube_id: "g9aDizJpd_s", title: "Supply and Demand" },
  ],
  "Price elasticity of demand": [
    { youtube_id: "slP8XZ6Nq40", title: "Elasticity of Demand" },
  ],
  "Arc, point, income and cross elasticity": [
    { youtube_id: "K5CHS-ga0Xc", title: "How to Calculate Point Price Elasticity of Demand" },
  ],
  "Cobweb analysis and price control": [
    { youtube_id: "YbLAASzzo6A", title: "Price Ceilings: Deadweight Loss" },
  ],
  "Cardinal utility and marginal choice": [
    { youtube_id: "deOzG8ss3CI", title: "Indifference Curve and Marginal Rate of Substitution" },
  ],
  "Ordinal choice, budgets and indifference curves": [
    { youtube_id: "Uq5Wzs96tiw", title: "Budget Line" },
  ],
  "Consumer equilibrium and partial derivatives": [
    { youtube_id: "nhSSu0Nzs30", title: "Optimal Point on a Budget Line" },
  ],
  "Consumer surplus and price effects": [
    { youtube_id: "1UtJGRojmIg", title: "Supply and Demand & Consumer/Producer Surplus" },
  ],
  "Production decisions in a Nigerian firm": [
    { youtube_id: "Q7-mCKOzNUI", title: "Lec 5: Production Theory" },
  ],
  "Production functions and time horizons": [
    { youtube_id: "ftmvsahQ6Wo", title: "Production Theory" },
  ],
  "Variable proportions and diminishing returns": [
    { youtube_id: "wSPlqoemzvM", title: "Law of Variable Proportions | Easy Explanation with Examples" },
  ],
  "Isoquants and marginal technical substitution": [
    { youtube_id: "LY5fXomMZIk", title: "Marginal rate of technical substitution | Production - Microeconomics" },
  ],
  "Putting production and cost together": [
    { youtube_id: "BltyXk4B-4c", title: "Cost Minimization with Isoquants and Isocosts | Zach's Math Zone" },
  ],
  "Isocosts and least-cost production": [
    { youtube_id: "n7BKuVVmPGU", title: "Microeconomics: Introduction to Isocosts" },
  ],
  "Returns to scale and expansion path": [
    { youtube_id: "w2Cl_dcQXQw", title: "Returns to scale (production in the long run)" },
  ],
  "Short-run and long-run cost reasoning": [
    { youtube_id: "qYKJdooEnwU", title: "Short-Run Cost Curves (Part 2)" },
  ],
};
export function curatedVideosForLesson(title: string): LessonVideo[] {
  return (SOURCES[title.trim()] ?? []).map((v) => ({
    id: "editorial-" + v.youtube_id + "-" + (v.start_seconds ?? 0),
    youtube_id: v.youtube_id,
    title: v.title,
    start_seconds: v.start_seconds ?? 0,
    end_seconds: v.end_seconds ?? null,
  }));
}
