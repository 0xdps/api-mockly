//go:build js && wasm

package d1

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"syscall/js"

	"github.com/syumai/workers-go/cloudflare"
)

type statement struct {
	sql  string
	args []any
}

func query(ctx context.Context, operation string, statements ...statement) (js.Value, error) {
	if err := ctx.Err(); err != nil {
		return js.Value{}, err
	}
	db := cloudflare.GetBinding("D1_QUERY")
	if db.Type() != js.TypeFunction {
		return js.Value{}, errors.New("DB binding is missing")
	}

	input := make([]any, len(statements))
	for i, stmt := range statements {
		input[i] = []any{stmt.sql, stmt.args}
	}

	type result struct {
		value js.Value
		err   error
	}
	done := make(chan result, 1)
	resolve := js.FuncOf(func(_ js.Value, args []js.Value) any {
		done <- result{value: args[0]}
		return nil
	})
	reject := js.FuncOf(func(_ js.Value, args []js.Value) any {
		done <- result{err: errors.New(args[0].Get("message").String())}
		return nil
	})
	defer resolve.Release()
	defer reject.Release()

	db.Invoke(operation, js.ValueOf(input)).Call("then", resolve, reject)
	response := <-done
	if response.err != nil {
		return js.Value{}, fmt.Errorf("D1 %s: %w", operation, response.err)
	}
	return response.value, nil
}

func first[T any](ctx context.Context, sql string, args ...any) (*T, error) {
	row, err := query(ctx, "first", statement{sql, args})
	if err != nil || row.IsNull() {
		return nil, err
	}
	var value T
	if err := json.Unmarshal([]byte(row.String()), &value); err != nil {
		return nil, fmt.Errorf("decode D1 row: %w", err)
	}
	return &value, nil
}

func all[T any](ctx context.Context, sql string, args ...any) ([]T, error) {
	rows, err := query(ctx, "all", statement{sql, args})
	if err != nil {
		return nil, err
	}
	var values []T
	if err := json.Unmarshal([]byte(rows.String()), &values); err != nil {
		return nil, fmt.Errorf("decode D1 rows: %w", err)
	}
	return values, nil
}
