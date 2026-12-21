// Local educational content for MenCare Health Hub.
// Educational use only. This is not medical diagnosis or treatment advice.

export const categories = [
  {
    id: 'prostate-health',
    name: 'Prostate Health',
    slug: 'prostate-health',
    description:
      'Educational topics about the prostate, benign enlargement, and prostate inflammation.',
    icon: '◈',
  },
  {
    id: 'urinary-health',
    name: 'Urinary Health',
    slug: 'urinary-health',
    description:
      'Educational topics about the urinary tract, urinary infections, and urethral inflammation.',
    icon: '◉',
  },
  {
    id: 'sexual-health',
    name: 'Sexual Health',
    slug: 'sexual-health',
    description:
      'Educational topics about sexual function, wellbeing, and when to talk to a clinician.',
    icon: '✦',
  },
  {
    id: 'sti-awareness',
    name: 'STI Awareness',
    slug: 'sti-awareness',
    description:
      'Educational topics about sexually transmitted infections, testing, and treatment.',
    icon: '◍',
  },
];

export const conditions = [
  {
    id: 'cond-prostatitis',
    name: 'Prostatitis',
    slug: 'prostatitis',
    categorySlug: 'prostate-health',
    definition:
      'Prostatitis is inflammation of the prostate gland. The prostate is a small gland below the bladder that surrounds the upper part of the urethra and makes part of the fluid in semen.',
    quickFact:
      'Prostatitis is inflammation, not cancer. It is one of the most common urinary tract problems in men under 50.',
    overview:
      'There are four types: acute bacterial, chronic bacterial, chronic prostatitis / chronic pelvic pain syndrome (CP/CPPS), and asymptomatic inflammatory prostatitis. Symptoms and treatment depend on the type.',
    sections: [
      {
        title: 'Possible causes',
        items: [
          'Bacteria travelling from the urethra into the prostate, or infected urine flowing back into the prostate ducts.',
          'A recent urinary tract infection, urinary catheter, or prostate procedure such as a biopsy.',
          'An enlarged prostate, a urinary tract abnormality, or injury to the pelvic area.',
          'In CP/CPPS the exact cause is unknown. It may involve the immune system, urine chemicals, or pelvic nerve and muscle problems.',
          'Some sexually transmitted infections, such as chlamydia, can be a cause in some men. Prostatitis is not always sexually transmitted.',
        ],
      },
      {
        title: 'Common symptoms',
        items: [
          'Pain or a burning feeling when passing urine.',
          'Difficulty urinating, dribbling, hesitancy, or a weak stream.',
          'Needing to urinate often, especially at night, or urgently.',
          'Cloudy urine, or blood in the urine.',
          'Pain in the lower abdomen, groin, lower back, or perineum (the area between the scrotum and anus).',
          'Pain or discomfort in the penis or testicles, or painful ejaculation.',
          'Fever, chills, and flu-like symptoms, mainly with acute bacterial prostatitis.',
        ],
      },
      {
        title: 'Risk factors',
        items: [
          'A recent urinary tract or bladder infection.',
          'A recent urinary catheter, prostate biopsy, or other urological procedure.',
          'An enlarged prostate or a urinary tract abnormality.',
          'Injury to the pelvic area, or a previous episode of prostatitis.',
          'A weakened immune system, for example with HIV.',
        ],
      },
      {
        title: 'Prevention and risk reduction',
        items: [
          'Get urinary symptoms checked early and finish any prescribed treatment for urinary tract infections.',
          'Drink enough fluids and do not hold urine for long periods.',
          'Practise safer sex, including condoms and regular testing, to lower the risk of sexually transmitted infections.',
          'Keep the genital area clean.',
          'Tell a healthcare professional about pelvic pain or urinary changes rather than waiting.',
        ],
      },
      {
        title: 'How it is assessed',
        items: [
          'A healthcare professional starts with a medical history and a physical examination.',
          'Urine tests look for infection. Blood tests, prostate fluid tests, or imaging may be used in some cases.',
          'Because symptoms can look like other conditions, a clinician may also rule out other problems.',
        ],
      },
      {
        title: 'Treatment overview',
        items: [
          'Bacterial prostatitis is treated with antibiotics. Acute cases can be severe and may need hospital care.',
          'CP/CPPS is managed by relieving symptoms. Options can include medicines that relax the bladder outlet, pain relief, pelvic floor physiotherapy, warm baths, and lifestyle changes.',
          'Asymptomatic inflammatory prostatitis usually needs no treatment.',
          'Do not start or stop antibiotics without medical advice.',
        ],
      },
      {
        title: 'Possible complications',
        items: [
          'Infection spreading into the blood in severe acute cases.',
          'A collection of pus in the prostate (prostate abscess).',
          'Sudden inability to pass urine (urinary retention).',
          'Chronic or recurring pain and repeated infections.',
          'Sexual difficulties, such as painful ejaculation or erectile problems.',
        ],
      },
    ],
    whenToSeekHelp: [
      'Pain or burning when urinating that lasts more than a day or two.',
      'Pelvic, groin, lower back, or genital pain that does not settle.',
      'Blood in the urine or semen.',
      'Symptoms that return after treatment.',
      'Any urinary symptoms together with a fever.',
    ],
    urgentSigns: [
      'Being unable to pass urine.',
      'Fever with chills and severe pain in the pelvis, groin, or lower back.',
      'Confusion, a very fast heartbeat, or feeling extremely unwell.',
      'Blood in the urine together with fever.',
    ],
    myths: [
      {
        myth: 'Prostatitis is always a sexually transmitted infection.',
        fact: 'Most cases are not. Bacteria often reach the prostate from the urinary tract, and many cases have no infection at all.',
      },
      {
        myth: 'Prostatitis is prostate cancer, or leads to it.',
        fact: 'Prostatitis is inflammation, not cancer, and it is not known to cause cancer.',
      },
      {
        myth: 'Only older men get prostatitis.',
        fact: 'It is the most common urinary tract problem in men under 50, but it can affect men of any age.',
      },
      {
        myth: 'Every type of prostatitis needs antibiotics.',
        fact: 'Only the bacterial types do. CP/CPPS is managed by relieving symptoms, and the asymptomatic type needs no treatment.',
      },
    ],
    symptomSlugs: [
      'painful-urination',
      'frequent-urination',
      'weak-urine-stream',
      'pelvic-pain',
      'blood-in-urine',
      'genital-discomfort',
    ],
    keyFacts: [
      'There are four types of prostatitis.',
      'It is the most common urinary tract problem in men younger than 50.',
      'Acute bacterial prostatitis can be serious and needs urgent care.',
      'Prostatitis is not cancer, but its symptoms can look like other conditions.',
    ],
    source: 'NIDDK, Mayo Clinic, NHS',
    sourceUrl:
      'https://www.niddk.nih.gov/health-information/urologic-diseases/prostate-problems/prostatitis-inflammation-prostate',
    reviewDate: '2026-09-01',
  },
  {
    id: 'cond-bph',
    name: 'Benign Prostatic Hyperplasia (BPH)',
    slug: 'bph',
    categorySlug: 'prostate-health',
    definition:
      'Benign prostatic hyperplasia (BPH) is a non-cancerous enlargement of the prostate gland. It is common as men get older and can press on the urethra, which may change how urine flows.',
    quickFact:
      'BPH is an enlarged prostate. It is not prostate cancer, although some symptoms can be similar to other prostate problems.',
    overview:
      'The prostate usually grows slowly with age. Many men have some enlargement without bothersome symptoms. Treatment depends on how much symptoms affect daily life.',
    sections: [
      {
        title: 'Common symptoms',
        items: [
          'Needing to urinate often, especially at night.',
          'A weak or interrupted urine stream.',
          'Difficulty starting to urinate, or straining to pass urine.',
          'A feeling that the bladder is not fully empty.',
          'Urgency, or sometimes leaking urine.',
        ],
      },
      {
        title: 'Risk factors',
        items: [
          'Age: BPH becomes more common as men get older.',
          'A family history of prostate problems.',
          'Some health conditions, such as obesity and diabetes, are linked to a higher chance of bothersome symptoms.',
        ],
      },
      {
        title: 'How it is assessed',
        items: [
          'A healthcare professional asks about symptoms and may use a symptom score questionnaire.',
          'Tests may include a urine test, a blood test, and a physical examination.',
          'Assessment helps rule out other causes of urinary symptoms, such as infection or prostate cancer.',
        ],
      },
      {
        title: 'Treatment overview',
        items: [
          'Watchful waiting: regular review when symptoms are mild.',
          'Lifestyle changes: drinking less before bedtime, reducing caffeine and alcohol, and staying active.',
          'Medicines: some relax the prostate and bladder neck, and others slow prostate growth.',
          'Procedures or surgery: an option when symptoms are severe, medicine does not help, or complications occur.',
        ],
      },
      {
        title: 'Possible complications',
        items: [
          'Sudden inability to pass urine (urinary retention).',
          'Urinary tract infections.',
          'Bladder stones.',
          'Kidney problems if urine flow is blocked for a long time.',
        ],
      },
    ],
    whenToSeekHelp: [
      'Urinary symptoms that bother you or change over time.',
      'A weak stream, straining, or a feeling that the bladder is not empty.',
      'Blood in the urine.',
      'Repeated urinary tract infections.',
    ],
    urgentSigns: [
      'Being suddenly unable to pass urine.',
      'Fever with severe pain in the lower back or side.',
      'Blood in the urine together with fever or severe pain.',
    ],
    myths: [
      {
        myth: 'BPH is prostate cancer.',
        fact: 'BPH is a non-cancerous enlargement of the prostate. It is not cancer, but a clinician can check for other causes of symptoms.',
      },
      {
        myth: 'BPH only needs treatment when it is painful.',
        fact: 'Treatment depends on how much symptoms affect daily life, not pain alone. Some complications need urgent care.',
      },
    ],
    symptomSlugs: ['frequent-urination', 'weak-urine-stream', 'urgent-urination', 'difficulty-starting'],
    keyFacts: [
      'BPH is a common non-cancerous enlargement of the prostate.',
      'Many men have enlargement without bothersome symptoms.',
      'New or changing urinary symptoms should be checked by a clinician.',
    ],
    source: 'NHS, NIDDK',
    sourceUrl: 'https://www.nhs.uk/conditions/prostate-enlargement/',
    reviewDate: '2026-09-01',
  },
  {
    id: 'cond-uti',
    name: 'Urinary Tract Infection (UTI)',
    slug: 'uti',
    categorySlug: 'urinary-health',
    definition:
      'A urinary tract infection (UTI) is an infection in any part of the urinary system, such as the bladder or urethra. UTIs are less common in men than in women, but they can happen at any age.',
    quickFact:
      'UTIs can affect men too. Burning or frequent urination can have several causes, so a clinician should assess new symptoms.',
    overview:
      'Most UTIs are caused by bacteria. In men, UTIs may be linked to a blocked urinary tract, an enlarged prostate, catheter use, or another underlying condition.',
    sections: [
      {
        title: 'Possible causes',
        items: [
          'Bacteria entering the urethra and travelling up into the bladder.',
          'An enlarged prostate or another blockage that stops the bladder emptying fully.',
          'Use of a urinary catheter.',
          'Kidney stones or other problems in the urinary tract.',
        ],
      },
      {
        title: 'Common symptoms',
        items: [
          'Pain or burning when passing urine.',
          'Needing to urinate more often or urgently.',
          'Cloudy, strong-smelling, or bloody urine.',
          'Pain in the lower abdomen or pelvis.',
          'Fever, chills, or back pain when the infection reaches the kidneys.',
        ],
      },
      {
        title: 'How it is assessed',
        items: [
          'A healthcare professional asks about symptoms and may examine you.',
          'A urine sample is usually tested to confirm infection and choose treatment.',
          'Repeat infections or unusual features may need further tests of the urinary tract.',
        ],
      },
      {
        title: 'Treatment overview',
        items: [
          'A clinician usually prescribes antibiotics for bacterial UTIs.',
          'Finish the full course as prescribed, even if you feel better.',
          'Some infections need further assessment or different treatment.',
          'Do not use leftover antibiotics or treat yourself without advice.',
        ],
      },
      {
        title: 'Possible complications',
        items: [
          'Kidney infection.',
          'Infection spreading into the blood in severe cases.',
          'Repeat infections, especially when the urinary tract is blocked.',
        ],
      },
    ],
    whenToSeekHelp: [
      'Burning or pain when urinating.',
      'Frequent or urgent urination that is new.',
      'Blood in the urine.',
      'Symptoms that do not settle or keep returning.',
    ],
    urgentSigns: [
      'Fever with chills and back or side pain.',
      'Being unable to pass urine.',
      'Confusion, feeling very unwell, or a fast heartbeat.',
    ],
    myths: [
      {
        myth: 'UTIs only affect women.',
        fact: 'UTIs can affect men too, although they are less common. In men they can be linked to a blockage or other urinary problem.',
      },
      {
        myth: 'Home remedies alone can clear any UTI.',
        fact: 'Bacterial UTIs usually need prescribed antibiotics. A clinician can confirm the cause and choose the right treatment.',
      },
    ],
    symptomSlugs: ['painful-urination', 'frequent-urination', 'urgent-urination', 'blood-in-urine'],
    keyFacts: [
      'UTIs can affect men, especially when there is a urinary blockage or catheter.',
      'A urine test helps confirm infection.',
      'Finish prescribed antibiotics as directed.',
    ],
    source: 'CDC, NHS',
    sourceUrl: 'https://www.cdc.gov/antibiotic-use/uti.html',
    reviewDate: '2026-09-01',
  },
  {
    id: 'cond-urethritis',
    name: 'Urethritis',
    slug: 'urethritis',
    categorySlug: 'urinary-health',
    definition:
      'Urethritis is inflammation of the urethra, the tube that carries urine from the bladder out of the body. It can be caused by infection or by non-infectious irritation.',
    quickFact:
      'Urethritis is inflammation of the urethra, most often caused by infection. Gonorrhoea and chlamydia are the main bacterial causes in men.',
    overview:
      'Urethritis is grouped by cause: gonococcal urethritis (caused by gonorrhoea), non-gonococcal urethritis (often chlamydia or other organisms), and non-infectious urethritis from injury or irritation.',
    sections: [
      {
        title: 'Possible causes',
        items: [
          'Gonococcal urethritis: caused by the bacterium that causes gonorrhoea.',
          'Non-gonococcal urethritis: often caused by chlamydia, and sometimes by other bacteria or viruses.',
          'Non-infectious causes: injury from a catheter or instrument, or irritation from soaps, spermicides, lubricants, or other chemicals.',
          'In some men no organism is found.',
        ],
      },
      {
        title: 'Common symptoms',
        items: [
          'Burning or pain when passing urine.',
          'Discharge from the penis (clear, white, yellow, or green).',
          'Itching, tingling, or irritation at the opening of the penis.',
          'Needing to urinate more often or urgently.',
          'Some people have no symptoms at all.',
        ],
      },
      {
        title: 'Risk factors',
        items: [
          'Sex without a condom.',
          'A new sexual partner, more than one partner, or a partner with an STI.',
          'A previous STI or previous urethritis.',
          'Recent catheter use or urethral instrumentation.',
          'Using products that irritate the genital area.',
        ],
      },
      {
        title: 'Prevention',
        items: [
          'Use condoms consistently and correctly.',
          'Have regular STI screening, especially with new partners.',
          'Make sure recent partners are tested and treated, and avoid sex until treatment is complete.',
          'Avoid soaps and chemicals that irritate the genital area.',
        ],
      },
      {
        title: 'How it is assessed',
        items: [
          'A healthcare professional asks about symptoms and sexual history and examines the genital area.',
          'Tests on a urine sample or urethral swab identify gonorrhoea, chlamydia, and other organisms.',
          'Testing for other STIs, such as HIV and syphilis, is usually offered too.',
        ],
      },
      {
        title: 'Treatment overview',
        items: [
          'Infectious urethritis is treated with antibiotics chosen for the likely or confirmed cause.',
          'Sexual partners usually need testing and treatment at the same time to prevent reinfection.',
          'Avoid sex until treatment is finished and symptoms have settled.',
          'Non-infectious urethritis is managed by removing the irritant and easing symptoms.',
        ],
      },
      {
        title: 'Possible complications',
        items: [
          'Infection spreading to the epididymis or the prostate.',
          'Narrowing of the urethra after repeated or severe inflammation.',
          'Passing the infection to partners.',
          'A higher chance of catching or passing on HIV.',
        ],
      },
    ],
    whenToSeekHelp: [
      'Any discharge from the penis or burning when urinating.',
      'Sex without a condom with a new partner, or a partner diagnosed with an STI.',
      'Symptoms that do not improve after treatment or that return.',
      'Pain or swelling in a testicle.',
    ],
    urgentSigns: [
      'Fever with severe testicle pain or swelling.',
      'Being unable to pass urine.',
      'Severe pelvic or lower abdominal pain.',
    ],
    myths: [
      {
        myth: 'Urethritis is always caused by an STI.',
        fact: 'Infection is the most common cause and many infections are sexually transmitted, but injury and chemical irritants can also cause it.',
      },
      {
        myth: 'If there is no discharge, there is no infection.',
        fact: 'Asymptomatic infections are common, so a person can have and pass on an infection without symptoms.',
      },
      {
        myth: 'Urethritis and a UTI are the same thing.',
        fact: 'Both can cause burning when urinating, but urethritis affects the urethra and is often sexually transmitted. The tests and treatment differ.',
      },
      {
        myth: 'Leftover antibiotics or home remedies can clear it.',
        fact: 'The right medicine depends on the cause, so testing comes first. Wrong treatment can leave the infection in place.',
      },
    ],
    symptomSlugs: ['painful-urination', 'penile-discharge', 'frequent-urination', 'genital-discomfort'],
    keyFacts: [
      'Urethritis is inflammation of the urethra, most often caused by infection.',
      'Many people with urethritis-causing infections have no symptoms.',
      'Sexual partners should be tested and treated to stop reinfection.',
      'Condoms and regular STI screening lower the risk.',
    ],
    source: 'CDC, WHO, NHS',
    sourceUrl: 'https://www.cdc.gov/std/treatment-guidelines/urethritis-and-cervicitis.htm',
    reviewDate: '2026-09-01',
  },
  {
    id: 'cond-ed',
    name: 'Erectile Dysfunction',
    slug: 'erectile-dysfunction',
    categorySlug: 'sexual-health',
    definition:
      'Erectile dysfunction (ED) is difficulty getting or keeping an erection firm enough for sexual activity. It is common and can have physical, emotional, or combined causes.',
    quickFact:
      'Erectile difficulties can have several causes, including health conditions, medicines, lifestyle, and emotional factors.',
    overview:
      'ED is not just a normal part of aging. It can be an early sign of heart or blood vessel problems, so it is worth discussing with a healthcare professional.',
    sections: [
      {
        title: 'Possible causes',
        items: [
          'Blood vessel or heart conditions, diabetes, and high blood pressure.',
          'Hormone problems, such as low testosterone.',
          'Medicines, alcohol, smoking, and some recreational drugs.',
          'Stress, anxiety, depression, and relationship difficulties.',
          'Nerve damage from surgery, injury, or long-term conditions.',
        ],
      },
      {
        title: 'Risk factors',
        items: [
          'Heart disease, diabetes, or high blood pressure.',
          'Smoking, heavy alcohol use, and lack of physical activity.',
          'Being overweight or obese.',
          'Stress, anxiety, or depression.',
        ],
      },
      {
        title: 'How it is assessed',
        items: [
          'A healthcare professional asks about symptoms, medicines, health history, and lifestyle.',
          'Blood tests may check for diabetes, hormone levels, or other conditions.',
          'The assessment helps find whether a physical, emotional, or combined cause is more likely.',
        ],
      },
      {
        title: 'Treatment overview',
        items: [
          'Treating underlying conditions, such as diabetes or high blood pressure, can help.',
          'Lifestyle changes can improve sexual function and overall health.',
          'Medicines and other treatments are available after assessment by a clinician.',
          'Counselling or sex therapy can help when emotional factors are involved.',
        ],
      },
      {
        title: 'Possible complications',
        items: [
          'Stress, low confidence, and relationship strain.',
          'An undiagnosed health condition, such as heart disease, may go untreated.',
        ],
      },
    ],
    whenToSeekHelp: [
      'Erectile difficulties that persist or cause concern.',
      'ED that starts suddenly, especially with other health changes.',
      'Loss of interest in sex or low sex drive.',
      'Concern about a medicine or health condition.',
    ],
    urgentSigns: [
      'Chest pain, shortness of breath, or other heart symptoms: seek urgent care.',
      'An erection that lasts several hours and is painful: get emergency care.',
    ],
    myths: [
      {
        myth: 'Erectile problems are always caused by stress alone.',
        fact: 'Erectile difficulties can have several causes, including health conditions, medicines, lifestyle, and emotional factors.',
      },
      {
        myth: 'ED is just a normal part of getting older.',
        fact: 'ED can be linked to treatable health conditions. A clinician can help find the cause.',
      },
    ],
    symptomSlugs: ['erectile-difficulty', 'genital-discomfort'],
    keyFacts: [
      'ED is common and can have physical, emotional, or combined causes.',
      'It can sometimes be an early sign of heart or blood vessel problems.',
      'Lifestyle changes and medical treatment can help.',
    ],
    source: 'NIDDK',
    sourceUrl:
      'https://www.niddk.nih.gov/health-information/urologic-diseases/erectile-dysfunction',
    reviewDate: '2026-09-01',
  },
  {
    id: 'cond-chlamydia',
    name: 'Chlamydia',
    slug: 'chlamydia',
    categorySlug: 'sti-awareness',
    definition:
      'Chlamydia is a common sexually transmitted infection caused by the bacterium Chlamydia trachomatis. It can infect the urethra, rectum, throat, and eyes.',
    quickFact:
      'Chlamydia often has no symptoms. Testing is the only way to know if you have it.',
    overview:
      'Chlamydia spreads through vaginal, anal, and oral sex. It is curable with antibiotics, and partners should be tested and treated too.',
    sections: [
      {
        title: 'Possible symptoms',
        items: [
          'Pain or burning when passing urine.',
          'Discharge from the penis.',
          'Pain or swelling in one or both testicles, though this is less common.',
          'Rectal pain, discharge, or bleeding.',
          'Many infections cause no symptoms at all.',
        ],
      },
      {
        title: 'How it spreads',
        items: [
          'Sex without a condom with a partner who has chlamydia.',
          'Chlamydia can pass on during vaginal, anal, or oral sex.',
          'It can pass from a pregnant person to a baby during birth.',
          'It is not spread by hugging, sharing food, or toilet seats.',
        ],
      },
      {
        title: 'Prevention',
        items: [
          'Use condoms correctly and consistently.',
          'Have regular STI screening if you are sexually active with new or multiple partners.',
          'Tell recent partners if you are diagnosed, so they can be tested and treated.',
          'Avoid sex until treatment is complete and a clinician says it is safe.',
        ],
      },
      {
        title: 'Testing and treatment',
        items: [
          'A urine sample or swab is usually used for testing.',
          'Chlamydia is treated with antibiotics prescribed by a healthcare professional.',
          'Finish the full course and follow advice about when sexual activity can restart.',
          'Testing for other STIs, such as gonorrhoea, HIV, and syphilis, is usually offered too.',
        ],
      },
      {
        title: 'Possible complications',
        items: [
          'Infection of the epididymis, which can affect fertility if untreated.',
          'Reactive arthritis.',
          'A higher chance of catching or passing on HIV.',
          'In women, pelvic inflammatory disease and infertility.',
        ],
      },
    ],
    whenToSeekHelp: [
      'Discharge from the penis or burning when urinating.',
      'Pain or swelling in a testicle.',
      'Sex without a condom with a new partner, or a partner diagnosed with an STI.',
      'You want STI screening and are not sure where to go.',
    ],
    urgentSigns: [
      'Fever with severe testicle pain or swelling.',
      'Being unable to pass urine.',
      'Severe lower abdominal pain.',
    ],
    myths: [
      {
        myth: 'You would know if you had chlamydia.',
        fact: 'Most people with chlamydia have no symptoms, so testing is the only way to know.',
      },
      {
        myth: 'Once treated, you cannot get chlamydia again.',
        fact: 'Having had chlamydia does not protect you from reinfection. Partners should be treated too.',
      },
      {
        myth: 'You can get chlamydia from a toilet seat.',
        fact: 'Chlamydia spreads through sexual contact, not casual contact.',
      },
    ],
    symptomSlugs: ['penile-discharge', 'painful-urination', 'testicle-pain', 'genital-discomfort'],
    keyFacts: [
      'Chlamydia is a common bacterial STI that often has no symptoms.',
      'It is curable with prescribed antibiotics.',
      'Sexual partners should be tested and treated.',
    ],
    source: 'CDC, NHS, WHO',
    sourceUrl: 'https://www.cdc.gov/std/chlamydia/',
    reviewDate: '2026-09-01',
  },
  {
    id: 'cond-gonorrhea',
    name: 'Gonorrhea',
    slug: 'gonorrhea',
    categorySlug: 'sti-awareness',
    definition:
      'Gonorrhea (also spelled gonorrhoea) is a sexually transmitted infection caused by the bacterium Neisseria gonorrhoeae. It can infect the urethra, rectum, throat, eyes, and cervix.',
    quickFact:
      'Gonorrhea is curable, but antibiotic resistance is a growing concern. Many infections cause no symptoms.',
    overview:
      'Gonorrhea spreads through sexual contact and can pass from a pregnant person to a baby during birth. Testing after a possible exposure matters, even if you feel well.',
    sections: [
      {
        title: 'Possible symptoms',
        items: [
          'Burning or pain when urinating.',
          'White, yellow, or green discharge from the penis.',
          'Pain or swelling in one testicle or the scrotum.',
          'Rectal infection: discharge, itching, soreness, bleeding, or painful bowel movements.',
          'Throat infection: usually no symptoms, sometimes a sore throat.',
          'Eye infection: redness, pain, and pus-like discharge.',
        ],
      },
      {
        title: 'How it spreads',
        items: [
          'Sexual contact with the penis, vagina, mouth, or anus of an infected partner.',
          'Ejaculation does not have to happen for the infection to pass on.',
          'From a pregnant person to a baby during childbirth.',
          'It is not spread by casual contact such as hugging or sharing food.',
          'Having had gonorrhea before does not protect you from catching it again.',
        ],
      },
      {
        title: 'Prevention',
        items: [
          'Use condoms correctly and consistently during vaginal, anal, and oral sex.',
          'Have regular screening if sexually active with new or multiple partners.',
          'Tell recent partners if you are diagnosed, so they can be tested and treated.',
          'Avoid sex until treatment is complete and a clinician says it is safe.',
        ],
      },
      {
        title: 'Testing and treatment',
        items: [
          'In men, testing is usually a urine sample. Swabs may be taken from the throat or rectum.',
          'Laboratory tests confirm the infection and help check for antibiotic resistance.',
          'Gonorrhea is treated with antibiotics prescribed by a healthcare professional.',
          'Self-treating or using leftover antibiotics is not safe and can add to resistance.',
        ],
      },
      {
        title: 'Possible complications',
        items: [
          'Painful inflammation of the epididymis, which can affect fertility if untreated.',
          'Spread through the blood, causing fever, joint pain or swelling, and skin sores.',
          'Eye infection that can damage the cornea.',
          'A higher chance of catching and passing on HIV.',
        ],
      },
    ],
    whenToSeekHelp: [
      'Discharge from the penis, burning when urinating, or testicle pain.',
      'Sex without a condom with a new partner, or a partner diagnosed with gonorrhea or another STI.',
      'Rectal or throat symptoms after a possible exposure.',
      'Symptoms that continue or return after treatment.',
    ],
    urgentSigns: [
      'Fever with joint pain or swelling and a rash or skin sores.',
      'Severe testicle pain or swelling.',
      'Being unable to pass urine.',
      'Painful, red eye with discharge or vision changes.',
    ],
    myths: [
      {
        myth: 'You would know if you had gonorrhea.',
        fact: 'Many people, especially with throat or rectal infection, have no symptoms but can still pass it on.',
      },
      {
        myth: 'You can only get it from intercourse with ejaculation.',
        fact: 'It spreads through vaginal, anal, and oral sex, and ejaculation is not needed.',
      },
      {
        myth: 'You can catch it from toilet seats, hugging, or sharing food.',
        fact: 'Gonorrhea spreads through sexual contact and from mother to baby at birth, not through casual contact.',
      },
      {
        myth: 'Home remedies or leftover antibiotics will cure it.',
        fact: 'It needs testing and a prescribed antibiotic. Wrong or partial treatment leaves the infection and adds to drug resistance.',
      },
    ],
    symptomSlugs: ['painful-urination', 'penile-discharge', 'testicle-pain', 'genital-discomfort'],
    keyFacts: [
      'Gonorrhea is a curable bacterial STI, but antibiotic resistance is a growing concern.',
      'Many infections cause no symptoms, so testing is the only way to know.',
      'Untreated gonorrhea can cause epididymitis in men and lead to infertility.',
      'Condoms, regular testing, and treating partners help prevent spread.',
    ],
    source: 'CDC, WHO, NHS',
    sourceUrl: 'https://www.cdc.gov/std/gonorrhea/',
    reviewDate: '2026-09-01',
  },
  {
    id: 'cond-herpes',
    name: 'Genital Herpes',
    slug: 'genital-herpes',
    categorySlug: 'sti-awareness',
    definition:
      'Genital herpes is a common sexually transmitted infection caused by the herpes simplex virus (HSV). It can cause painful blisters or sores in the genital area and sometimes the mouth.',
    quickFact:
      'Genital herpes is common and can be managed. Many people have mild or no symptoms.',
    overview:
      'There are two types of HSV. Both can cause genital herpes. The virus stays in the body, so outbreaks can come back, but they are often milder over time.',
    sections: [
      {
        title: 'Possible symptoms',
        items: [
          'Small blisters or painful sores around the genitals, anus, or mouth.',
          'Itching, tingling, or burning before a sore appears.',
          'Pain when passing urine if sores are near the urethra.',
          'Flu-like symptoms during a first outbreak, such as fever and swollen glands.',
          'Many people have no symptoms or symptoms that are easy to miss.',
        ],
      },
      {
        title: 'How it spreads',
        items: [
          'Skin-to-skin contact during vaginal, anal, or oral sex.',
          'The virus can spread when sores are present, and sometimes when there are no visible sores.',
          'It can pass from a mother to a baby during birth.',
        ],
      },
      {
        title: 'Prevention',
        items: [
          'Use condoms, which lower the risk but do not fully prevent spread because skin contact can still happen.',
          'Avoid sex while sores or symptoms are present.',
          'Tell partners about the diagnosis so you can make decisions together.',
          'Talk to a clinician if you are pregnant or planning a pregnancy.',
        ],
      },
      {
        title: 'Testing and treatment',
        items: [
          'A clinician may take a swab from a sore to confirm the virus.',
          'Blood tests can show whether you have been exposed, but results need careful interpretation.',
          'Antiviral medicines can shorten outbreaks and reduce how often they return.',
          'Treatment and support are based on your symptoms and needs.',
        ],
      },
      {
        title: 'Possible complications',
        items: [
          'Repeat outbreaks, which are often milder than the first.',
          'Passing the virus to a newborn during birth, which can be serious.',
          'A higher chance of catching or passing on HIV.',
          'Emotional stress, which can be helped with support and information.',
        ],
      },
    ],
    whenToSeekHelp: [
      'Painful sores or blisters in the genital or anal area.',
      'A partner has been diagnosed with genital herpes.',
      'You are pregnant and have symptoms or a partner with herpes.',
      'Symptoms that do not settle or keep returning.',
    ],
    urgentSigns: [
      'Fever with severe headache, confusion, or neck stiffness.',
      'Being unable to pass urine because of pain or swelling.',
      'A newborn with fever, blisters, or poor feeding: get urgent care.',
    ],
    myths: [
      {
        myth: 'Genital herpes only spreads when you have sores.',
        fact: 'The virus can sometimes spread when there are no visible sores, although the risk is higher during an outbreak.',
      },
      {
        myth: 'A herpes diagnosis means you can never have a normal relationship.',
        fact: 'Genital herpes is common and can be managed. Many people have fulfilling relationships with open communication and treatment.',
      },
    ],
    symptomSlugs: ['genital-discomfort', 'painful-urination'],
    keyFacts: [
      'Genital herpes is a common, manageable sexually transmitted infection.',
      'Many people have mild or no symptoms.',
      'Antiviral medicines can shorten outbreaks and reduce how often they return.',
    ],
    source: 'CDC, NHS, WHO',
    sourceUrl: 'https://www.cdc.gov/std/herpes/',
    reviewDate: '2026-09-01',
  },
];

export const symptoms = [
  {
    id: 'symptom-painful-urination',
    name: 'Pain or burning when urinating',
    slug: 'painful-urination',
    description:
      'A burning, stinging, or painful feeling while passing urine. It is a common symptom that can have several causes, including infection, irritation, or inflammation.',
    possibleCauses: [
      'Urinary tract infection (UTI)',
      'Urethritis',
      'Prostatitis',
      'Genital herpes sores near the urethra',
    ],
    conditionSlugs: ['uti', 'urethritis', 'prostatitis', 'genital-herpes'],
    whenToSeekHelp: [
      'The feeling lasts more than a day or two.',
      'You have discharge, fever, or back pain.',
      'You see blood in your urine.',
    ],
    source: 'NHS, CDC',
    sourceUrl: 'https://www.nhs.uk/conditions/urinary-tract-infections-utis/',
  },
  {
    id: 'symptom-frequent-urination',
    name: 'Frequent or nighttime urination',
    slug: 'frequent-urination',
    description:
      'Needing to pass urine more often than usual, or waking at night to urinate. This can happen with age, but new or changing symptoms should be checked.',
    possibleCauses: [
      'Benign prostatic hyperplasia (BPH)',
      'Urinary tract infection (UTI)',
      'Prostatitis',
      'Other bladder or prostate conditions',
    ],
    conditionSlugs: ['bph', 'uti', 'prostatitis'],
    whenToSeekHelp: [
      'The change is new or bothers your sleep or daily life.',
      'It comes with pain, fever, or blood in the urine.',
      'You cannot pass urine at all: get urgent care.',
    ],
    source: 'NHS, NIDDK',
    sourceUrl: 'https://www.nhs.uk/conditions/prostate-enlargement/',
  },
  {
    id: 'symptom-urgent-urination',
    name: 'Urgent need to urinate',
    slug: 'urgent-urination',
    description:
      'A sudden, strong need to pass urine that is hard to delay. It can be linked to irritation, infection, prostate changes, or bladder habits.',
    possibleCauses: [
      'Urinary tract infection (UTI)',
      'Benign prostatic hyperplasia (BPH)',
      'Prostatitis',
      'Bladder irritation or other bladder conditions',
    ],
    conditionSlugs: ['uti', 'bph', 'prostatitis'],
    whenToSeekHelp: [
      'Urgency starts suddenly or comes with pain.',
      'You also have fever, blood in urine, or back pain.',
      'It keeps you from daily activities.',
    ],
    source: 'NHS',
    sourceUrl: 'https://www.nhs.uk/conditions/urinary-incontinence/',
  },
  {
    id: 'symptom-weak-stream',
    name: 'Weak urine stream or straining',
    slug: 'weak-urine-stream',
    description:
      'A slow, weak, or interrupted stream, or needing to strain to pass urine. These changes can happen with prostate enlargement or other urinary problems.',
    possibleCauses: [
      'Benign prostatic hyperplasia (BPH)',
      'Prostatitis',
      'Urethral narrowing (stricture)',
      'Other bladder or prostate conditions',
    ],
    conditionSlugs: ['bph', 'prostatitis'],
    whenToSeekHelp: [
      'You strain to urinate or the stream is weaker than before.',
      'You feel the bladder is not fully empty.',
      'You cannot pass urine at all: get urgent care.',
    ],
    source: 'NHS, NIDDK',
    sourceUrl: 'https://www.nhs.uk/conditions/prostate-enlargement/',
  },
  {
    id: 'symptom-difficulty-starting',
    name: 'Difficulty starting urination',
    slug: 'difficulty-starting',
    description:
      'Waiting before urine starts to flow, or needing to push to begin. This can be linked to prostate changes or other urinary conditions.',
    possibleCauses: ['Benign prostatic hyperplasia (BPH)', 'Prostatitis', 'Urethral narrowing'],
    conditionSlugs: ['bph', 'prostatitis'],
    whenToSeekHelp: [
      'Difficulty starting is new or getting worse.',
      'It comes with pain or blood in the urine.',
      'You cannot pass urine at all: get urgent care.',
    ],
    source: 'NHS',
    sourceUrl: 'https://www.nhs.uk/conditions/prostate-enlargement/',
  },
  {
    id: 'symptom-blood-in-urine',
    name: 'Blood in urine',
    slug: 'blood-in-urine',
    description:
      'Urine that looks pink, red, or brown, or blood visible in the toilet. Blood in urine always needs a healthcare professional to check the cause.',
    possibleCauses: [
      'Urinary tract infection (UTI)',
      'Prostatitis',
      'Kidney or bladder stones',
      'Prostate enlargement or other prostate conditions',
    ],
    conditionSlugs: ['uti', 'prostatitis', 'bph'],
    whenToSeekHelp: [
      'Any blood in the urine should be checked by a clinician.',
      'It comes with fever or pain.',
      'It keeps happening or you feel very unwell.',
    ],
    source: 'NHS',
    sourceUrl: 'https://www.nhs.uk/conditions/blood-in-urine/',
  },
  {
    id: 'symptom-genital-discomfort',
    name: 'Genital discomfort or itching',
    slug: 'genital-discomfort',
    description:
      'Pain, itching, tingling, or irritation around the penis, scrotum, or genitals. This can have several causes, including infection or irritation.',
    possibleCauses: [
      'Urethritis',
      'Genital herpes',
      'Chlamydia or gonorrhea',
      'Prostatitis',
      'Irritation from soaps or other products',
    ],
    conditionSlugs: ['urethritis', 'genital-herpes', 'chlamydia', 'gonorrhea', 'prostatitis'],
    whenToSeekHelp: [
      'Discomfort that does not settle.',
      'You notice sores, discharge, or swelling.',
      'You had sex without a condom with a new partner.',
    ],
    source: 'NHS, CDC',
    sourceUrl: 'https://www.nhs.uk/conditions/sexually-transmitted-infections-stis/',
  },
  {
    id: 'symptom-penile-discharge',
    name: 'Discharge from the penis',
    slug: 'penile-discharge',
    description:
      'Fluid coming from the opening of the penis that is not urine or semen. It can be clear, white, yellow, or green. A healthcare professional should assess it.',
    possibleCauses: [
      'Urethritis',
      'Chlamydia',
      'Gonorrhea',
      'Other sexually transmitted infections',
    ],
    conditionSlugs: ['urethritis', 'chlamydia', 'gonorrhea'],
    whenToSeekHelp: [
      'Any discharge from the penis.',
      'It comes with burning when urinating or testicle pain.',
      'A partner has an STI or you had sex without a condom with a new partner.',
    ],
    source: 'CDC, NHS',
    sourceUrl: 'https://www.cdc.gov/std/treatment-guidelines/urethritis-and-cervicitis.htm',
  },
  {
    id: 'symptom-testicle-pain',
    name: 'Testicle pain or swelling',
    slug: 'testicle-pain',
    description:
      'Pain, swelling, or tenderness in one or both testicles. Sudden severe pain needs urgent medical care.',
    possibleCauses: [
      'Epididymitis (inflammation of the epididymis)',
      'Gonorrhea or chlamydia',
      'Prostatitis',
      'Injury, twisting of the testicle, or other causes',
    ],
    conditionSlugs: ['gonorrhea', 'chlamydia', 'prostatitis'],
    whenToSeekHelp: [
      'Pain or swelling that does not settle.',
      'It comes with fever or discharge.',
      'Sudden severe pain needs emergency care right away.',
    ],
    source: 'NHS',
    sourceUrl: 'https://www.nhs.uk/conditions/testicle-pain/',
  },
  {
    id: 'symptom-pelvic-pain',
    name: 'Pelvic, groin, or lower back pain',
    slug: 'pelvic-pain',
    description:
      'Pain in the lower abdomen, pelvis, groin, lower back, or the area between the scrotum and anus. The cause can be urinary, muscular, or other.',
    possibleCauses: ['Prostatitis', 'Chronic pelvic pain syndrome', 'Urinary tract infection (UTI)'],
    conditionSlugs: ['prostatitis', 'uti'],
    whenToSeekHelp: [
      'Pain that lasts or keeps returning.',
      'It comes with fever, urinary changes, or blood in urine.',
      'Pain is severe or sudden.',
    ],
    source: 'NIDDK, NHS',
    sourceUrl:
      'https://www.niddk.nih.gov/health-information/urologic-diseases/prostate-problems/prostatitis-inflammation-prostate',
  },
  {
    id: 'symptom-erectile-difficulty',
    name: 'Erectile or sexual difficulties',
    slug: 'erectile-difficulty',
    description:
      'Difficulty getting or keeping an erection, or changes in sexual function or sex drive. Stress, health conditions, and medicines can all play a part.',
    possibleCauses: [
      'Erectile dysfunction',
      'Stress, anxiety, or relationship difficulties',
      'Heart or blood vessel conditions, diabetes, or hormone problems',
      'Medicines or lifestyle factors',
    ],
    conditionSlugs: ['erectile-dysfunction'],
    whenToSeekHelp: [
      'Difficulties that persist or cause concern.',
      'A change that starts suddenly.',
      'Concern about a medicine, health condition, or low sex drive.',
    ],
    source: 'NIDDK',
    sourceUrl:
      'https://www.niddk.nih.gov/health-information/urologic-diseases/erectile-dysfunction',
  },
];

export const facilities = [
  {
    id: 'fac-1',
    name: 'Central Urology Clinic',
    type: 'Urology clinic',
    location: 'City Centre',
    address: '12 Market Street, City Centre',
    phone: '+1 555 0101',
    email: 'appointments@central-urology.example',
    services: ['Urology', 'Prostate assessment', 'Urinary symptoms'],
    openingHours: 'Mon–Fri, 8:00–17:00',
    emergency: false,
    description:
      'Outpatient urology service for urinary symptoms, prostate assessment, and follow-up care.',
  },
  {
    id: 'fac-2',
    name: 'Northside Sexual Health Service',
    type: 'Sexual health clinic',
    location: 'North District',
    address: '48 Highland Road, North District',
    phone: '+1 555 0102',
    email: 'bookings@northside-health.example',
    services: ['STI testing', 'STI treatment', 'Sexual health advice', 'Confidential walk-in'],
    openingHours: 'Mon–Sat, 9:00–18:00',
    emergency: false,
    description:
      'Confidential sexual health testing, treatment, and advice, including regular STI screening.',
  },
  {
    id: 'fac-3',
    name: 'Riverside General Hospital',
    type: 'Hospital',
    location: 'Riverside',
    address: '3 Riverside Way, Riverside',
    phone: '+1 555 0103',
    email: 'info@riverside-hospital.example',
    services: ['Emergency care', 'Urology', 'General medical care', 'Diagnostic imaging'],
    openingHours: 'Open 24 hours',
    emergency: true,
    description:
      'General hospital with emergency care and specialist urology services. Visit the emergency department for urgent warning signs.',
  },
  {
    id: 'fac-4',
    name: 'Eastgate Family Medical Practice',
    type: 'General practice',
    location: 'Eastgate',
    address: '77 Eastgate Lane, Eastgate',
    phone: '+1 555 0104',
    email: 'reception@eastgate-medical.example',
    services: ['General medical care', 'Referrals', 'Urinary symptoms', 'Health checks'],
    openingHours: 'Mon–Fri, 8:30–17:30',
    emergency: false,
    description:
      'Family doctor service for general health concerns and referrals to specialist care.',
  },
  {
    id: 'fac-5',
    name: 'Harbour Men’s Health Centre',
    type: 'Community health centre',
    location: 'Harbour',
    address: '9 Dock Road, Harbour',
    phone: '+1 555 0105',
    email: 'hello@harbour-menshealth.example',
    services: ['Sexual and reproductive health', 'STI testing', 'Urology', 'Counselling'],
    openingHours: 'Mon–Fri, 9:00–17:00, Sat 10:00–14:00',
    emergency: false,
    description:
      'Community health centre focused on men’s health, screening, and confidential support.',
  },
  {
    id: 'fac-6',
    name: 'Westbury Community Clinic',
    type: 'Community health centre',
    location: 'Westbury',
    address: '25 Park Avenue, Westbury',
    phone: '+1 555 0106',
    email: 'clinic@westbury-health.example',
    services: ['General medical care', 'STI testing', 'Urinary symptoms'],
    openingHours: 'Mon–Fri, 9:00–16:30',
    emergency: false,
    description:
      'Local clinic offering general medical care, STI testing, and initial assessment of urinary symptoms.',
  },
  {
    id: 'fac-7',
    name: 'Southbank Urology and Diagnostics',
    type: 'Urology clinic',
    location: 'Southbank',
    address: '14 Southbank Quay, Southbank',
    phone: '+1 555 0107',
    email: 'care@southbank-urology.example',
    services: ['Urology', 'Prostate assessment', 'Diagnostic imaging', 'Kidney and bladder care'],
    openingHours: 'Mon–Fri, 8:00–18:00',
    emergency: false,
    description:
      'Outpatient clinic for prostate assessment, imaging, and kidney and bladder conditions.',
  },
  {
    id: 'fac-8',
    name: 'City Urgent Care Centre',
    type: 'Urgent care',
    location: 'City Centre',
    address: '60 Station Road, City Centre',
    phone: '+1 555 0108',
    email: 'urgentcare@city-health.example',
    services: ['Urgent care', 'General medical care', 'Wound care'],
    openingHours: 'Daily, 8:00–22:00',
    emergency: false,
    description:
      'Walk-in urgent care for problems that are not life-threatening but need same-day attention.',
  },
];

export const facilityTypes = [
  'Urology clinic',
  'Sexual health clinic',
  'Hospital',
  'General practice',
  'Community health centre',
  'Urgent care',
];

export const facilityServices = [
  'Urology',
  'Prostate assessment',
  'Urinary symptoms',
  'STI testing',
  'STI treatment',
  'Sexual health advice',
  'Sexual and reproductive health',
  'General medical care',
  'Emergency care',
  'Counselling',
];
