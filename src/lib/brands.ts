import {
  siToyota,
  siHonda,
  siFord,
  siChevrolet,
  siNissan,
  siBmw,
  siAudi,
  siVolkswagen,
  siHyundai,
  siKia,
  siSubaru,
  siMazda,
  siJeep,
  siRam,
  siChrysler,
  siCadillac,
  siAcura,
  siInfiniti,
  siTesla,
  siVolvo,
  siPorsche,
  siMini,
  siMitsubishi,
  type SimpleIcon,
} from 'simple-icons'

export interface Brand {
  name: string
  /** simple-icons SVG path; brands without a licensed-safe icon render as wordmarks */
  icon?: SimpleIcon
}

/**
 * Most common makes on US roads. Logos are used for fitment identification
 * only — never framed as partnership or endorsement (see marquee/footer copy).
 * Mercedes-Benz, GMC, Dodge, Lexus have no simple-icons entry → wordmark chip.
 */
export const BRANDS: Brand[] = [
  { name: 'Toyota', icon: siToyota },
  { name: 'Ford', icon: siFord },
  { name: 'Chevrolet', icon: siChevrolet },
  { name: 'Honda', icon: siHonda },
  { name: 'Nissan', icon: siNissan },
  { name: 'Jeep', icon: siJeep },
  { name: 'Ram', icon: siRam },
  { name: 'GMC' },
  { name: 'Hyundai', icon: siHyundai },
  { name: 'Kia', icon: siKia },
  { name: 'Subaru', icon: siSubaru },
  { name: 'BMW', icon: siBmw },
  { name: 'Mercedes-Benz' },
  { name: 'Volkswagen', icon: siVolkswagen },
  { name: 'Audi', icon: siAudi },
  { name: 'Mazda', icon: siMazda },
  { name: 'Dodge' },
  { name: 'Lexus' },
  { name: 'Acura', icon: siAcura },
  { name: 'Infiniti', icon: siInfiniti },
  { name: 'Cadillac', icon: siCadillac },
  { name: 'Chrysler', icon: siChrysler },
  { name: 'Tesla', icon: siTesla },
  { name: 'Volvo', icon: siVolvo },
  { name: 'Porsche', icon: siPorsche },
  { name: 'Mini', icon: siMini },
  { name: 'Mitsubishi', icon: siMitsubishi },
]
