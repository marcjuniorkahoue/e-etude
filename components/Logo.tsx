import Image from 'next/image'

export default function Logo({ size = 48 }: { size?: number }) {
  return (
    <Image
      src="/logo.png"
      alt="Logo ENA"
      width={size}
      height={size}
      style={{ width: 'auto', height: size }}
      className="object-contain"
      priority
    />
  )
}