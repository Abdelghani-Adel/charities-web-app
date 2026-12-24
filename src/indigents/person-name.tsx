/** A name in the list and the title of that person's file: the first moves into the second. */
export function PersonName({ person }: { person: { id: string; fullName: string } }) {
  return (
    <span
      className="inline-block"
      style={{ viewTransitionName: `person-${person.id}`, viewTransitionClass: 'person' }}
    >
      {person.fullName}
    </span>
  )
}
