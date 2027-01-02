# `drizzle-orm`

- **Installed Version**: `0.45.4` (`package.json` range: `^0.45.4`)
- **Dependency Type**: `dependency`
- **Description**: Drizzle ORM package for SQL databases
- **License**: `Apache-2.0`
- **Homepage**: https://orm.drizzle.team
- **Project Usage**: Imported in **65** file(s)

## Package Entrypoints & Exports

- **Main**: `./index.cjs`
- **Module (ESM)**: `./index.js`
- **Types**: `./index.d.ts`
- **Export Subpaths**: `drizzle-orm/alias`, `drizzle-orm/batch`, `drizzle-orm/casing`, `drizzle-orm/column-builder`, `drizzle-orm/column`, `drizzle-orm/entity`, `drizzle-orm/errors`, `drizzle-orm`, `drizzle-orm/logger`, `drizzle-orm/migrator`, `drizzle-orm/operations`, `drizzle-orm/primary-key`, `drizzle-orm/query-promise`, `drizzle-orm/relations`, `drizzle-orm/runnable-query`, `drizzle-orm/selection-proxy`, `drizzle-orm/session`, `drizzle-orm/subquery`, `drizzle-orm/table`, `drizzle-orm/table.utils`
- **Peer Dependencies**: `@aws-sdk/client-rds-data@>=3`, `@cloudflare/workers-types@>=4`, `@electric-sql/pglite@>=0.2.0`, `@libsql/client@>=0.10.0`, `@libsql/client-wasm@>=0.10.0`, `@neondatabase/serverless@>=0.10.0`, `@op-engineering/op-sqlite@>=2`, `@opentelemetry/api@^1.4.1`, `@planetscale/database@>=1.13`, `@prisma/client@*`, `@tidbcloud/serverless@*`, `@types/better-sqlite3@*`, `@types/pg@*`, `@types/sql.js@*`, `@upstash/redis@>=1.34.7`, `@vercel/postgres@>=0.8.0`, `@xata.io/client@*`, `better-sqlite3@>=7`, `bun-types@*`, `expo-sqlite@>=14.0.0`, `gel@>=2`, `knex@*`, `kysely@*`, `mysql2@>=2`, `@netlify/db@>=0.4.0`, `pg@>=8`, `postgres@>=3`, `sql.js@>=1`, `sqlite3@>=5`

## Usage in This Repository

- **Imported Subpaths**: `drizzle-orm`, `drizzle-orm/mysql-core`, `drizzle-orm/mysql2`
- **Files**:
  - `src/actions/announcements.ts`
  - `src/actions/applications.ts`
  - `src/actions/archives.ts`
  - `src/actions/author-submissions.ts`
  - `src/actions/blinding.ts`
  - `src/actions/chat.ts`
  - `src/actions/doi-registration.ts`
  - `src/actions/email-templates.ts`
  - `src/actions/event-log.ts`
  - `src/actions/messages.ts`
  - `src/actions/notifications.ts`
  - `src/actions/payments.ts`
  - `src/actions/paypal-actions.ts`
  - `src/actions/production.ts`
  - `src/actions/profile.ts`
  - `src/actions/promotion.ts`
  - `src/actions/publications.ts`
  - `src/actions/push.ts`
  - `src/actions/razorpay-actions.ts`
  - `src/actions/references.ts`
  - ...and 45 more file(s)

### Imported Symbols Observed

| File | Subpath | Imported Clause |
| :--- | :--- | :--- |
| `src/actions/announcements.ts` | `drizzle-orm` | `{ eq, desc, and, or, isNull, gt, sql }` |
| `src/actions/applications.ts` | `drizzle-orm` | `{ eq }` |
| `src/actions/archives.ts` | `drizzle-orm` | `{ eq, desc, and, sql, ne, inArray, asc }` |
| `src/actions/author-submissions.ts` | `drizzle-orm` | `"server-only" import { and, eq, sql, desc, inArray }` |
| `src/actions/blinding.ts` | `drizzle-orm` | `{ and, desc, eq, inArray }` |
| `src/actions/chat.ts` | `drizzle-orm` | `{ eq, and, or, asc, like, not, inArray, sql }` |
| `src/actions/doi-registration.ts` | `drizzle-orm` | `{ and, eq }` |
| `src/actions/email-templates.ts` | `drizzle-orm` | `{ eq }` |
| `src/actions/event-log.ts` | `drizzle-orm` | `{ eq, asc }` |
| `src/actions/messages.ts` | `drizzle-orm` | `{ eq }` |
| `src/actions/notifications.ts` | `drizzle-orm` | `{ eq, count, and, inArray, desc, or, isNull, gt, sql }` |
| `src/actions/payments.ts` | `drizzle-orm` | `{ eq, desc, and }` |
| `src/actions/paypal-actions.ts` | `drizzle-orm` | `{ and, desc, eq, ne, sql }` |
| `src/actions/production.ts` | `drizzle-orm` | `"server-only"; import { and, asc, desc, eq, inArray, isNull, ne }` |
| `src/actions/profile.ts` | `drizzle-orm` | `{ eq, sql, and, desc, inArray }` |

## Exported Functions & Hooks

| Subpath | Function / Hook | Arguments & Return Signature | Notes |
| :--- | :--- | :--- | :--- |
| `drizzle-orm` | `aliasedTable` | `(table: T, tableAlias: string) => T` | — |
| `drizzle-orm` | `aliasedRelation` | `(relation: T, tableAlias: string) => T` | — |
| `drizzle-orm` | `aliasedTableColumn` | `(column: T, tableAlias: string) => T` | — |
| `drizzle-orm` | `mapColumnsInAliasedSQLToAlias` | `(query: Aliased<unknown>, alias: string) => Aliased<unknown>` | — |
| `drizzle-orm` | `mapColumnsInSQLToAlias` | `(query: SQL<unknown>, alias: string) => SQL<unknown>` | — |
| `drizzle-orm` | `is` | `(value: any, type: T) => boolean` | — |
| `drizzle-orm` | `getOperators` | `() => { and: (...conditions: (SQLWrapper \| undefined)[]) => SQL<unknown> \| undefine...` | — |
| `drizzle-orm` | `getOrderByOperators` | `() => { sql: typeof sql; asc: (column: SQLWrapper \| AnyColumn) => SQL<unknown>; des...` | — |
| `drizzle-orm` | `extractTablesRelationalConfig` | `(schema: Record<string, unknown>, configHelpers: (table: Table<TableConfig<Column<any, object, object>>>) => any) => { tables: TTables; tableNamesMap: Record<string, string>; }` | — |
| `drizzle-orm` | `relations` | `(table: AnyTable<{ name: TTableName; }>, relations: (helpers: { one: <TForeignTable extends Table, TColumns extends [AnyColumn<{ tableName:...) => Relations<TTableName, TRelations>` | — |
| `drizzle-orm` | `createOne` | `(sourceTable: Table<TableConfig<Column<any, object, object>>>) => <TForeignTable extends Table, TColumns extends [AnyColumn<{ tableName: TTable...` | — |
| `drizzle-orm` | `createMany` | `(sourceTable: Table<TableConfig<Column<any, object, object>>>) => <TForeignTable extends Table>(referencedTable: TForeignTable, config?: { rela...` | — |
| `drizzle-orm` | `normalizeRelation` | `(schema: TablesRelationalConfig, tableNamesMap: Record<string, string>, relation: Relation<string>) => NormalizedRelation` | — |
| `drizzle-orm` | `createTableRelationsHelpers` | `(sourceTable: AnyTable<{ name: TTableName; }>) => { one: <TForeignTable extends Table, TColumns extends [AnyColumn<{ tableName:...` | — |
| `drizzle-orm` | `mapRelationalRow` | `(tablesConfig: TablesRelationalConfig, tableConfig: TableRelationalConfig, row: unknown[], buildQueryResultSelection: { dbKey: string; tsKey: string; field: Aliased<unknown> \| SQL<unknown> \| Column<ColumnB..., mapColumnValue?: ((value: unknown) => unknown) \| undefined) => Record<string, unknown>` | — |
| `drizzle-orm` | `bindIfParam` | `(value: unknown, column: SQLWrapper) => SQLChunk` | — |
| `drizzle-orm` | `and` | `(...conditions: (SQLWrapper \| undefined)[]) => SQL<unknown> \| undefined` | Combine a list of conditions with the `and` operator. Conditions that are equal `undefined` are automatically ignored. ## Examples ```ts db.select().from(cars) .where( and( eq(cars |
| `drizzle-orm` | `or` | `(...conditions: (SQLWrapper \| undefined)[]) => SQL<unknown> \| undefined` | Combine a list of conditions with the `or` operator. Conditions that are equal `undefined` are automatically ignored. ## Examples ```ts db.select().from(cars) .where( or( eq(cars.m |
| `drizzle-orm` | `not` | `(condition: SQLWrapper) => SQL<unknown>` | Negate the meaning of an expression using the `not` keyword. ## Examples ```ts // Select cars _not_ made by GM or Ford. db.select().from(cars) .where(not(inArray(cars.make, ['GM',  |
| `drizzle-orm` | `inArray` | `(column: Aliased<T>, values: SQLWrapper \| (T \| Placeholder<string, any>)[]) => SQL<unknown>` | Test whether the first parameter, a column or expression, has a value from a list passed as the second argument. ## Examples ```ts // Select cars made by Ford or GM. db.select().fr |
| `drizzle-orm` | `notInArray` | `(column: Aliased<T>, values: SQLWrapper \| (Placeholder<string, any> \| T)[]) => SQL<unknown>` | Test whether the first parameter, a column or expression, has a value that is not present in a list passed as the second argument. ## Examples ```ts // Select cars made by any comp |
| `drizzle-orm` | `isNull` | `(value: SQLWrapper) => SQL<unknown>` | Test whether an expression is NULL. By the SQL standard, NULL is neither equal nor not equal to itself, so it's recommended to use `isNull` and `notIsNull` for comparisons to NULL. |
| `drizzle-orm` | `isNotNull` | `(value: SQLWrapper) => SQL<unknown>` | Test whether an expression is not NULL. By the SQL standard, NULL is neither equal nor not equal to itself, so it's recommended to use `isNull` and `notIsNull` for comparisons to N |
| `drizzle-orm` | `exists` | `(subquery: SQLWrapper) => SQL<unknown>` | Test whether a subquery evaluates to have any rows. ## Examples ```ts // Users whose `homeCity` column has a match in a cities // table. db .select() .from(users) .where( exists(db |
| `drizzle-orm` | `notExists` | `(subquery: SQLWrapper) => SQL<unknown>` | Test whether a subquery doesn't include any result rows. ## Examples ```ts // Users whose `homeCity` column doesn't match // a row in the cities table. db .select() .from(users) .w |
| `drizzle-orm` | `between` | `(column: Aliased<unknown>, min: SQLWrapper \| T, max: SQLWrapper \| T) => SQL<unknown>` | Test whether an expression is between two values. This is an easier way to express range tests, which would be expressed mathematically as `x <= a <= y` but in SQL would have to be |
| `drizzle-orm` | `notBetween` | `(column: Aliased<unknown>, min: SQLWrapper \| T, max: SQLWrapper \| T) => SQL<unknown>` | Test whether an expression is not between two values. This, like `between`, includes its endpoints, so if the `column` is equal to `min` or `max`, in this case it will evaluate to  |
| `drizzle-orm` | `like` | `(column: Aliased<unknown> \| SQL<unknown> \| Column<ColumnBaseConfig<ColumnDataType, string>, obje..., value: string \| SQLWrapper) => SQL<unknown>` | Compare a column to a pattern, which can include `%` and `_` characters to match multiple variations. Including `%` in the pattern matches zero or more characters, and including `_ |
| `drizzle-orm` | `notLike` | `(column: Aliased<unknown> \| SQL<unknown> \| Column<ColumnBaseConfig<ColumnDataType, string>, obje..., value: string \| SQLWrapper) => SQL<unknown>` | The inverse of like - this tests that a given column does not match a pattern, which can include `%` and `_` characters to match multiple variations. Including `%` in the pattern m |
| `drizzle-orm` | `ilike` | `(column: Aliased<unknown> \| SQL<unknown> \| Column<ColumnBaseConfig<ColumnDataType, string>, obje..., value: string \| SQLWrapper) => SQL<unknown>` | Case-insensitively compare a column to a pattern, which can include `%` and `_` characters to match multiple variations. Including `%` in the pattern matches zero or more character |
| `drizzle-orm` | `notIlike` | `(column: Aliased<unknown> \| SQL<unknown> \| Column<ColumnBaseConfig<ColumnDataType, string>, obje..., value: string \| SQLWrapper) => SQL<unknown>` | The inverse of ilike - this case-insensitively tests that a given column does not match a pattern, which can include `%` and `_` characters to match multiple variations. Including  |
| `drizzle-orm` | `arrayContains` | `(column: Aliased<T>, values: SQLWrapper \| Placeholder<string, any> \| T) => SQL<unknown>` | Test that a column or expression contains all elements of the list passed as the second argument. ## Throws The argument passed in the second array can't be empty: if an empty is p |
| `drizzle-orm` | `arrayContained` | `(column: Aliased<T>, values: SQLWrapper \| Placeholder<string, any> \| T) => SQL<unknown>` | Test that the list passed as the second argument contains all elements of a column or expression. ## Throws The argument passed in the second array can't be empty: if an empty is p |
| `drizzle-orm` | `arrayOverlaps` | `(column: Aliased<T>, values: SQLWrapper \| Placeholder<string, any> \| T) => SQL<unknown>` | Test that a column or expression contains any elements of the list passed as the second argument. ## Throws The argument passed in the second array can't be empty: if an empty is p |
| `drizzle-orm` | `eq` | `(left: TColumn, right: SQLWrapper \| TColumn["_"]["data"]) => SQL<unknown>` | Test that two values are equal. Remember that the SQL standard dictates that two NULL values are not equal, so if you want to test whether a value is null, you may want to use `isN |
| `drizzle-orm` | `ne` | `(left: TColumn, right: SQLWrapper \| TColumn["_"]["data"]) => SQL<unknown>` | Test that two values are not equal. Remember that the SQL standard dictates that two NULL values are not equal, so if you want to test whether a value is not null, you may want to  |
| `drizzle-orm` | `gt` | `(left: TColumn, right: SQLWrapper \| TColumn["_"]["data"]) => SQL<unknown>` | Test that the first expression passed is greater than the second expression. ## Examples ```ts // Select cars made after 2000. db.select().from(cars) .where(gt(cars.year, 2000)) `` |
| `drizzle-orm` | `gte` | `(left: TColumn, right: SQLWrapper \| TColumn["_"]["data"]) => SQL<unknown>` | Test that the first expression passed is greater than or equal to the second expression. Use `gt` to test whether an expression is strictly greater than another. ## Examples ```ts  |
| `drizzle-orm` | `lt` | `(left: TColumn, right: SQLWrapper \| TColumn["_"]["data"]) => SQL<unknown>` | Test that the first expression passed is less than the second expression. ## Examples ```ts // Select cars made before 2000. db.select().from(cars) .where(lt(cars.year, 2000)) ``` |
| `drizzle-orm` | `lte` | `(left: TColumn, right: SQLWrapper \| TColumn["_"]["data"]) => SQL<unknown>` | Test that the first expression passed is less than or equal to the second expression. ## Examples ```ts // Select cars made before 2000. db.select().from(cars) .where(lte(cars.year |
| `drizzle-orm` | `asc` | `(column: SQLWrapper \| AnyColumn) => SQL<unknown>` | Used in sorting, this specifies that the given column or expression should be sorted in ascending order. By the SQL standard, ascending order is the default, so it is not usually n |
| `drizzle-orm` | `desc` | `(column: SQLWrapper \| AnyColumn) => SQL<unknown>` | Used in sorting, this specifies that the given column or expression should be sorted in descending order. ## Examples ```ts // Select users, with the most recently created // recor |
| `drizzle-orm` | `count` | `(expression?: SQLWrapper \| undefined) => SQL<number>` | Returns the number of values in `expression`. ## Examples ```ts // Number employees with null values db.select({ value: count() }).from(employees) // Number of employees where `nam |
| `drizzle-orm` | `countDistinct` | `(expression: SQLWrapper) => SQL<number>` | Returns the number of non-duplicate values in `expression`. ## Examples ```ts // Number of employees where `name` is distinct db.select({ value: countDistinct(employees.name) }).fr |
| `drizzle-orm` | `avg` | `(expression: SQLWrapper) => SQL<string \| null>` | Returns the average (arithmetic mean) of all non-null values in `expression`. ## Examples ```ts // Average salary of an employee db.select({ value: avg(employees.salary) }).from(em |
| `drizzle-orm` | `avgDistinct` | `(expression: SQLWrapper) => SQL<string \| null>` | Returns the average (arithmetic mean) of all non-null and non-duplicate values in `expression`. ## Examples ```ts // Average salary of an employee where `salary` is distinct db.sel |
| `drizzle-orm` | `sum` | `(expression: SQLWrapper) => SQL<string \| null>` | Returns the sum of all non-null values in `expression`. ## Examples ```ts // Sum of every employee's salary db.select({ value: sum(employees.salary) }).from(employees) ``` |
| `drizzle-orm` | `sumDistinct` | `(expression: SQLWrapper) => SQL<string \| null>` | Returns the sum of all non-null and non-duplicate values in `expression`. ## Examples ```ts // Sum of every employee's salary where `salary` is distinct (no duplicates) db.select({ |
| `drizzle-orm` | `max` | `(expression: T) => SQL<(T extends AnyColumn ? T["_"]["data"] : string) \| null>` | Returns the maximum value in `expression`. ## Examples ```ts // The employee with the highest salary db.select({ value: max(employees.salary) }).from(employees) ``` |
| `drizzle-orm` | `min` | `(expression: T) => SQL<(T extends AnyColumn ? T["_"]["data"] : string) \| null>` | Returns the minimum value in `expression`. ## Examples ```ts // The employee with the lowest salary db.select({ value: min(employees.salary) }).from(employees) ``` |
| `drizzle-orm` | `l2Distance` | `(column: SQLWrapper \| AnyColumn, value: string \| number[] \| string[] \| TypedQueryBuilder<any, unknown, unknown>) => SQL<unknown>` | Used in sorting and in querying, if used in sorting, this specifies that the given column or expression should be sorted in an order that minimizes the L2 distance to the given val |
| `drizzle-orm` | `l1Distance` | `(column: SQLWrapper \| AnyColumn, value: string \| number[] \| string[] \| TypedQueryBuilder<any, unknown, unknown>) => SQL<unknown>` | L1 distance is one of the possible distance measures between two probability distribution vectors and it is calculated as the sum of the absolute differences. The smaller the dista |
| `drizzle-orm` | `innerProduct` | `(column: SQLWrapper \| AnyColumn, value: string \| number[] \| string[] \| TypedQueryBuilder<any, unknown, unknown>) => SQL<unknown>` | Used in sorting and in querying, if used in sorting, this specifies that the given column or expression should be sorted in an order that minimizes the inner product distance to th |
| `drizzle-orm` | `cosineDistance` | `(column: SQLWrapper \| AnyColumn, value: string \| number[] \| string[] \| TypedQueryBuilder<any, unknown, unknown>) => SQL<unknown>` | Used in sorting and in querying, if used in sorting, this specifies that the given column or expression should be sorted in an order that minimizes the cosine distance to the given |
| `drizzle-orm` | `hammingDistance` | `(column: SQLWrapper \| AnyColumn, value: string \| number[] \| string[] \| TypedQueryBuilder<any, unknown, unknown>) => SQL<unknown>` | Hamming distance between two strings or vectors of equal length is the number of positions at which the corresponding symbols are different. In other words, it measures the minimum |
| `drizzle-orm` | `jaccardDistance` | `(column: SQLWrapper \| AnyColumn, value: string \| number[] \| string[] \| TypedQueryBuilder<any, unknown, unknown>) => SQL<unknown>` | ## Examples ```ts // Sort cars by embedding similarity // to the given embedding db.select().from(cars) .orderBy(jaccardDistance(cars.embedding, embedding)); ``` |
| `drizzle-orm` | `isSQLWrapper` | `(value: unknown) => boolean` | — |
| `drizzle-orm` | `name` | `(value: string) => Name` | **DEPRECATED**: Use `sql.identifier` instead. |
| `drizzle-orm` | `isDriverValueEncoder` | `(value: unknown) => boolean` | — |
| `drizzle-orm` | `param` | `(value: TData, encoder?: DriverValueEncoder<TData, TDriver> \| undefined) => Param<TData, TDriver>` | **DEPRECATED**: Use `sql.param` instead. |

_Showing first 60 of 145 exported functions._

## Exported Classes & Constructors

| Subpath | Class | Constructor Signature | Key Members | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `drizzle-orm` | `ColumnAliasProxyHandler` | `(table: Table<TableConfig<Column<any, object, object>>> \| View<string, boolean, ColumnsSelection>) => ColumnAliasProxyHandler<TColumn>` | `TColumn`, `table`, `get` | — |
| `drizzle-orm` | `TableAliasProxyHandler` | `(alias: string, replaceOriginalName: boolean) => TableAliasProxyHandler<T>` | `T`, `alias`, `replaceOriginalName`, `get` | — |
| `drizzle-orm` | `RelationTableAliasProxyHandler` | `(alias: string) => RelationTableAliasProxyHandler<T>` | `T`, `alias`, `get` | — |
| `drizzle-orm` | `ColumnBuilder` | `(name: T["name"], dataType: T["dataType"], columnType: T["columnType"]) => ColumnBuilder<T, TRuntimeConfig, TTypeConfig, TExtraConfig>` | `T`, `TRuntimeConfig`, `TTypeConfig`, `TExtraConfig`, `config`, `$type`, `notNull`, `default`, `$defaultFn`, `$default`, `$onUpdateFn`, `$onUpdate`, `primaryKey`, `generatedAlwaysAs` | — |
| `drizzle-orm` | `Column` | `(table: Table<TableConfig<Column<any, object, object>>>, config: ColumnRuntimeConfig<T["data"], TRuntimeConfig>) => Column<T, TRuntimeConfig, TTypeConfig>` | `T`, `TRuntimeConfig`, `TTypeConfig`, `table`, `name`, `keyAsName`, `primary`, `notNull`, `default`, `defaultFn`, `onUpdateFn`, `hasDefault`, `isUnique`, `uniqueName`, `uniqueType` | — |
| `drizzle-orm` | `DrizzleError` | `(__0: { message?: string \| undefined; cause?: unknown; }) => DrizzleError` | — | — |
| `drizzle-orm` | `DrizzleQueryError` | `(query: string, params: any[], cause?: Error \| undefined) => DrizzleQueryError` | `query`, `params`, `cause` | — |
| `drizzle-orm` | `TransactionRollbackError` | `() => TransactionRollbackError` | — | — |
| `drizzle-orm` | `ConsoleLogWriter` | `() => ConsoleLogWriter` | `write` | — |
| `drizzle-orm` | `DefaultLogger` | `(config?: { writer: LogWriter; } \| undefined) => DefaultLogger` | `writer`, `logQuery` | — |
| `drizzle-orm` | `NoopLogger` | `() => NoopLogger` | `logQuery` | — |
| `drizzle-orm` | `QueryPromise` | `() => QueryPromise<T>` | `T`, `catch`, `finally`, `then`, `execute` | — |
| `drizzle-orm` | `Relation` | `(sourceTable: Table<TableConfig<Column<any, object, object>>>, referencedTable: AnyTable<{ name: TTableName; }>, relationName: string \| undefined) => Relation<TTableName>` | `TTableName`, `sourceTable`, `referencedTable`, `relationName`, `$brand`, `referencedTableName`, `fieldName`, `withFieldName` | — |
| `drizzle-orm` | `Relations` | `(table: AnyTable<{ name: TTableName; }>, config: (helpers: { one: <TForeignTable extends Table, TColumns extends [AnyColumn<{ tableName:...) => Relations<TTableName, TConfig>` | `TTableName`, `TConfig`, `table`, `config`, `$brand` | — |
| `drizzle-orm` | `One` | `(sourceTable: Table<TableConfig<Column<any, object, object>>>, referencedTable: AnyTable<{ name: TTableName; }>, config: RelationConfig<TTableName, string, AnyColumn<{ tableName: TTableName; }>[]> \| undefined, isNullable: TIsNullable) => One<TTableName, TIsNullable>` | `TTableName`, `TIsNullable`, `config`, `isNullable`, `$relationBrand`, `withFieldName` | — |
| `drizzle-orm` | `Many` | `(sourceTable: Table<TableConfig<Column<any, object, object>>>, referencedTable: AnyTable<{ name: TTableName; }>, config: { relationName: string; } \| undefined) => Many<TTableName>` | `TTableName`, `config`, `$relationBrand`, `withFieldName` | — |
| `drizzle-orm` | `FakePrimitiveParam` | `() => FakePrimitiveParam` | — | This class is used to indicate a primitive param value that is used in `sql` tag. It is only used on type level and is never instantiated at runtime. If you see a value of this typ |
| `drizzle-orm` | `StringChunk` | `(value: string \| string[]) => StringChunk` | `value`, `getSQL` | — |
| `drizzle-orm` | `SQL` | `(queryChunks: SQLChunk[]) => SQL<T>` | `T`, `queryChunks`, `shouldInlineParams`, `append`, `toQuery`, `buildQueryFromSourceParams`, `mapInlineParam`, `getSQL`, `as`, `mapWith`, `inlineParams`, `if` | — |
| `drizzle-orm` | `Name` | `(value: string) => Name` | `value`, `brand`, `getSQL` | Any DB name (table, column, index etc.) |
| `drizzle-orm` | `Param` | `(value: TDataType, encoder?: DriverValueEncoder<TDataType, TDriverParamType> \| undefined) => Param<TDataType, TDriverParamType>` | `TDataType`, `TDriverParamType`, `value`, `encoder`, `brand`, `getSQL` | Parameter value that is optionally bound to an encoder (for example, a column). |
| `drizzle-orm` | `Placeholder` | `(name: TName) => Placeholder<TName, TValue>` | `TName`, `TValue`, `name`, `protected`, `getSQL` | — |
| `drizzle-orm` | `View` | `(__0: { name: TName; schema: string \| undefined; selectedFields: ColumnsSelection; query: SQL...) => View<TName, TExisting, TSelection>` | `TName`, `TExisting`, `TSelection`, `$inferSelect`, `getSQL` | — |
| `drizzle-orm` | `Subquery` | `(sql: SQL<unknown>, fields: TSelectedFields, alias: string, isWith?: boolean \| undefined, usedTables?: string[] \| undefined) => Subquery<TAlias, TSelectedFields>` | `TAlias`, `TSelectedFields` | — |
| `drizzle-orm` | `WithSubquery` | `(sql: SQL<unknown>, fields: TSelection, alias: string, isWith?: boolean \| undefined, usedTables?: string[] \| undefined) => WithSubquery<TAlias, TSelection>` | `TAlias`, `TSelection` | — |
| `drizzle-orm` | `Table` | `(name: string, schema: string \| undefined, baseName: string) => Table<T>` | `T`, `$inferSelect`, `$inferInsert` | — |
| `drizzle-orm/mysql-core` | `CheckBuilder` | `(name: string, value: SQL<unknown>) => CheckBuilder` | `name`, `value`, `brand` | — |
| `drizzle-orm/mysql-core` | `Check` | `(table: MySqlTable<TableConfig>, builder: CheckBuilder) => Check` | `table`, `name`, `value` | — |
| `drizzle-orm/mysql-core` | `MySqlBigInt53Builder` | `(name: T["name"], unsigned?: boolean \| undefined) => MySqlBigInt53Builder<T>` | `T` | — |
| `drizzle-orm/mysql-core` | `MySqlBigInt53` | `(table: MySqlTable<TableConfig>, config: ColumnBuilderRuntimeConfig<T["data"], MySqlColumnWithAutoIncrementConfig & { unsigned: ...) => MySqlBigInt53<T>` | `T`, `getSQLType`, `mapFromDriverValue` | — |
| `drizzle-orm/mysql-core` | `MySqlBigInt64Builder` | `(name: T["name"], unsigned?: boolean \| undefined) => MySqlBigInt64Builder<T>` | `T` | — |
| `drizzle-orm/mysql-core` | `MySqlBigInt64` | `(table: MySqlTable<TableConfig>, config: ColumnBuilderRuntimeConfig<T["data"], MySqlColumnWithAutoIncrementConfig & { unsigned: ...) => MySqlBigInt64<T>` | `T`, `getSQLType`, `mapFromDriverValue` | — |
| `drizzle-orm/mysql-core` | `MySqlBinaryBuilder` | `(name: T["name"], length: number \| undefined) => MySqlBinaryBuilder<T>` | `T` | — |
| `drizzle-orm/mysql-core` | `MySqlBinary` | `(table: MySqlTable<TableConfig>, config: ColumnBuilderRuntimeConfig<T["data"], MySqlBinaryConfig>) => MySqlBinary<T>` | `T`, `length`, `mapFromDriverValue`, `getSQLType` | — |
| `drizzle-orm/mysql-core` | `MySqlBooleanBuilder` | `(name: T["name"]) => MySqlBooleanBuilder<T>` | `T` | — |

## Exported Variables, Constants & Components

| Subpath | Export Name | Type / Value Shape | Notes |
| :--- | :--- | :--- | :--- |
| `drizzle-orm` | `entityKind` | `typeof entityKind` | — |
| `drizzle-orm` | `hasOwnEntityKind` | `typeof hasOwnEntityKind` | — |
| `drizzle-orm` | `noopDecoder` | `DriverValueDecoder<any, any>` | — |
| `drizzle-orm` | `noopEncoder` | `DriverValueEncoder<any, any>` | — |
| `drizzle-orm` | `noopMapper` | `DriverValueMapper<any, any>` | — |
| `drizzle-orm` | `textDecoder` | `TextDecoder \| null` | — |
| `drizzle-orm` | `ViewBaseConfig` | `typeof ViewBaseConfig` | — |
| `drizzle-orm/mysql-core` | `MySqlViewConfig` | `typeof MySqlViewConfig` | — |
| `drizzle-orm/entity` | `entityKind` | `typeof entityKind` | — |
| `drizzle-orm/entity` | `hasOwnEntityKind` | `typeof hasOwnEntityKind` | — |

## Options, Config Variables & Exported Types

| Subpath | Type / Interface | Key Fields / Properties |
| :--- | :--- | :--- |
| `drizzle-orm` | `ColumnDataType` | — |
| `drizzle-orm` | `Dialect` | — |
| `drizzle-orm` | `GeneratedStorageMode` | — |
| `drizzle-orm` | `GeneratedType` | — |
| `drizzle-orm` | `GeneratedColumnConfig` | — |
| `drizzle-orm` | `GeneratedIdentityConfig` | — |
| `drizzle-orm` | `ColumnBuilderBaseConfig` | — |
| `drizzle-orm` | `MakeColumnConfig` | — |
| `drizzle-orm` | `ColumnBuilderTypeConfig` | — |
| `drizzle-orm` | `ColumnBuilderRuntimeConfig` | — |
| `drizzle-orm` | `ColumnBuilderExtraConfig` | — |
| `drizzle-orm` | `NotNull` | — |
| `drizzle-orm` | `HasDefault` | — |
| `drizzle-orm` | `IsPrimaryKey` | — |
| `drizzle-orm` | `IsAutoincrement` | — |
| `drizzle-orm` | `HasRuntimeDefault` | — |
| `drizzle-orm` | `$Type` | — |
| `drizzle-orm` | `HasGenerated` | — |
| `drizzle-orm` | `IsIdentity` | — |
| `drizzle-orm` | `ColumnBuilderBase` | — |
| `drizzle-orm` | `BuildColumn` | — |
| `drizzle-orm` | `BuildIndexColumn` | — |
| `drizzle-orm` | `BuildColumns` | — |
| `drizzle-orm` | `BuildExtraConfigColumns` | — |
| `drizzle-orm` | `ChangeColumnTableName` | — |
| `drizzle-orm` | `ColumnBaseConfig` | — |
| `drizzle-orm` | `ColumnTypeConfig` | — |
| `drizzle-orm` | `ColumnRuntimeConfig` | — |
| `drizzle-orm` | `UpdateColConfig` | — |
| `drizzle-orm` | `AnyColumn` | — |
| `drizzle-orm` | `GetColumnData` | — |
| `drizzle-orm` | `InferColumnsDataTypes` | — |
| `drizzle-orm` | `DrizzleEntity` | — |
| `drizzle-orm` | `DrizzleEntityClass` | — |
| `drizzle-orm` | `Logger` | — |
| `drizzle-orm` | `LogWriter` | — |
| `drizzle-orm` | `RequiredKeyOnly` | — |
| `drizzle-orm` | `OptionalKeyOnly` | — |
| `drizzle-orm` | `SelectedFieldsFlat` | — |
| `drizzle-orm` | `SelectedFieldsFlatFull` | — |
| `drizzle-orm` | `SelectedFields` | — |
| `drizzle-orm` | `SelectedFieldsOrdered` | — |
| `drizzle-orm` | `TableRelationsKeysOnly` | — |
| `drizzle-orm` | `ExtractTableRelationsFromSchema` | — |
| `drizzle-orm` | `ExtractObjectValues` | — |

_Showing first 45 of 341 exported types/interfaces._

## Deprecations & Latest Approach

The following `@deprecated` symbols/options were detected in the installed declarations:

- **`name`** (`drizzle-orm`): Use `sql.identifier` instead.
- **`param`** (`drizzle-orm`): Use `sql.param` instead.
- **`placeholder`** (`drizzle-orm`): Use `sql.placeholder` instead.
- **`SQL.as`** (`drizzle-orm`): Use ``sql<DataType>`query`.as(alias)`` instead.
- **`InferModel`** (`drizzle-orm`): Use one of the alternatives: {@link InferSelectModel} / {@link InferInsertModel}, or `table.$inferSelect` / `table.$inferInsert`
- **`primaryKey`** (`drizzle-orm/mysql-core`): : Please use primaryKey({ columns: [] }) instead of this function
- **`isMySqlSchema`** (`drizzle-orm/mysql-core`): - use `instanceof MySqlSchema`
