# web-app

See README.md for the stack, commands and where things live.

## Lists

Every list, existing or new, follows these rules:

- **Paged.** Always. The API answers `{ total, pageSize, items }` (`Page<T>` in `src/lib/api.ts`; `src/common/paging.ts` in backend-core) and the table ends with `<Pager>`. A list the API must send whole, such as the managed lists that also fill dropdowns, is cut with `pageOf`. The one exception is a page made to be printed (`src/indigents/indigent-report.tsx`), which shows every row. The tables of the reports pages (`src/reports/report-table.tsx`) open with their first 10 rows, are paged after "show all", and print whole.
- **Filters and page live in the URL**, through nuqs: `useFilters({ ... })` from `src/lib/use-filters.ts`, or `usePage()` when there are no filters. Never `useState`. Short readable keys (`status`, `area`, `page`), and changing a filter goes back to page 1.
- **The page size is chosen in `<Pager>`** (10 to 1000, `?size=`). Send it to the API with the page: `...paging` from `useFilters`, or `usePageSize()`. Tables on reports pages and the import result have a fixed size (`sized={false}`).
- **A "clear filters" button** beside the filters: `<ClearFilters>`.
- **More than two filters go inside `<Filters>`**, which keeps them behind a button on phones.
- **Search uses `<SearchBox>`.** Text that can be a person's name, National ID or phone never goes in the URL. Use `usePrivateSearch()` for it, which keeps it in the history entry, and `api.getPeople()`, which sends it to the API in a header.
- **Can be printed**, this page or all of them, with the filters: load it with `usePrintableList` instead of `useQuery` (`src/components/printable-list.tsx`), put `<PrintButton>` beside the filters and `<PrintHeading>` above, with every filter in words, and give what paper does not need (filters, buttons, the actions column) `print:hidden`. The API endpoint must take `size` (`sizeParam` in backend-core).
- Read filters with a parser that ignores unknown values (`parseAsStringLiteral`, `parseAsIdOf`), so an edited URL never breaks the page.

## Tabs

The open tab lives in the URL as `?tab=`: `useTab(TABS)` with the components in `src/components/ui/tabs.tsx`. The first tab is the default and leaves the URL clean. Changing tab drops the filters and page of the one left; filters that all the tabs share are named in the second argument and stay (`src/reports/use-report-filters.ts`).
