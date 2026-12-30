import Image from "next/image";

export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <Image
      src="/bramble-mark.svg"
      alt=""
      width={size}
      height={size}
      style={{ borderRadius: 999 }}
    />
  );
}
