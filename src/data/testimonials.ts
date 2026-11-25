export interface Testimonial {
  name: string;
  logo: string;
  quote: string;
}

export const TESTIMONIALS: Testimonial[] = [
  {
    name: "Mark International Kidney Center",
    logo: "/images/clients/mark-international-kidney-center.png",
    quote:
      "MI Kidney Centre is focusing on spreading Dialysis services in different districts of Nepal, prioritizing rural cities with frequent screening and awareness programs for Kidney diseases.",
  },
  {
    name: "Buddhanilkantha Healthcare Pvt. Ltd.",
    logo: "/images/clients/buddhanilkantha-healthcare.png",
    quote:
      "A team of doctors committed to providing affordable and high-quality basic medical services believes in preventing and reducing illness within an affordable setup.",
  },
  {
    name: "Charak Hospital Pvt. Ltd.",
    logo: "/images/clients/charak-hospital.jpg",
    quote:
      "Charak Memorial Hospital strives for excellence in quality, hygiene, and technology, meeting public health needs in the Western Region through innovation and cost-effective solutions.",
  },
  {
    name: "Maya Metro Hospital pvt. Ltd.",
    logo: "/images/clients/maya-metro-hospital.png",
    quote:
      "MMTH, part of NEHCO, champions equitable healthcare and quality education through collaborative efforts.",
  },
  {
    name: "Manmohan Hospital",
    logo: "/images/clients/manmohan-hospital.jpg",
    quote:
      "This hospital plays a vital role related to health issues and their solution in the far west development region in Nepal, with great experience and an expert doctors team.",
  },
];

export interface FAQ {
  question: string;
  answer: string;
}

/** Real FAQ answers taken from the reference site. */
export const FAQS: FAQ[] = [
  {
    question: "Why DANPHE is different from other available in the market",
    answer:
      "DANPHE-HMIS with EMR by Imark Digital has been offered to customers for many years, providing advantages in managing business processes more effectively. DANPHE is a 100% web-based HMIS solution available in the market with trust. Unlike other HMIS systems on the market that offer inadequate solutions to meet hospital needs, DANPHE from Imark Digital is capable of controlling inventory, purchase orders, entry planning, accounting, human resource management, and clinical management solutions.",
  },
  {
    question: "What are the security aspects of DANPHE?",
    answer:
      "As we have been in the market for many years, we have always prioritized security. It has been proven that DANPHE HMIS is fully secure from various unexpected technical intrusions. The software provides valuable ways to protect the centralized database and facilitates access for relevant departments or units with accurate permissions. The database in the system is secured in several ways: Access to the system is restricted to only two entities: the admin and individuals with legal authority (user-based permissions and controls). Software and module logins are effectively password protected. All passwords are individually generated. For security reasons, these passwords need to be changed at regular intervals.",
  },
  {
    question:
      "Is it true that extremely less time is required to implement DANPHE HMIS?",
    answer:
      "DANPHE follows a phased-based implementation modality that facilitates timely and cost-effective service. We assert that DANPHE HMIS implementation is faster and more reliable compared to others. We provide a guarantee to our respected clients that their proposed software will go live according to defined protocols and within defined time frames.",
  },
  {
    question:
      "Is DANPHE HMIS suitable for all small to big healthcare institution?",
    answer:
      "This is an extremely deep and important question that has been asked many times by most growing industry verticals. Well, don't worry about business size or scale, DANPHE is capable enough to easily get fitted in any size or type of healthcare institution, may it be a small nursing home, a medium-sized hospital, or a large multi-specialty tertiary care center.",
  },
  {
    question:
      "Is it possible to transfer the entire existing data to the newly implemented DANPHE System?",
    answer:
      "Yes, of course. Data migration is feasible in DANPHE, which is a plus point with our latest DANPHE product. In some cases and modules, the facility may not be available as per the rules of the governing body.",
  },
  {
    question:
      "Does Imark Digital offer after sales support services for DANPHE HMIS System?",
    answer:
      "In case of any inconvenience regarding software operation or implementation, our technical executives are here to resolve all system-related issues and hassles. We have a dedicated team of support engineers assigned to each hospital to take care of their needs.",
  },
];
