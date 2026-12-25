interface Props {
  src: string
  poster: string
  label: string
  captions?: string
}

export default function Film({ src, poster, label, captions }: Props) {
  return <figure>
    <video controls playsInline preload="none" aria-label={label} poster={poster} src={src} data-film="">
      {captions && <track kind="captions" label="English" srcLang="en" src={captions} />}
      <a href={src}>{label}</a>
    </video>
  </figure>
}
