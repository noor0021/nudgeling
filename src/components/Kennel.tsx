export function Kennel({ isNew }: { isNew: boolean }) {
  return (
    <svg width="115" height="91" viewBox="234.5 602.5 115 91.5" role="img" aria-label={isNew ? 'The new kennel' : 'A kennel'}>
      <path d="M248 694V648L292 612L336 648V694Z" fill={isNew ? '#E8E2F6' : '#F4D3C6'} />
      <path
        d="M238 652L292 606L346 652"
        fill="none"
        stroke={isNew ? '#9C8FC4' : '#A98572'}
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M276 694V668A16 16 0 0 1 308 668V694Z" fill="#8C6F61" />
      {isNew && (
        <g transform="translate(292 638) scale(.42)">
          <path
            d="M-18-6H18C19-16 33-14 30-4C29.3-2 28-.7 26 0C28 .7 29.3 2 30 4C33 14 19 16 18 6H-18C-19 16-33 14-30 4C-29.3 2-28 .7-26 0C-28-.7-29.3-2-30-4C-33-14-19-16-18-6Z"
            fill="#F8E3A1"
            stroke="#CDB99A"
            strokeWidth="3"
          />
        </g>
      )}
    </svg>
  )
}
