'use strict';

// MODULES //

var apply = require( 'atomic-json-patch' ).apply;
var tape = require( 'tape' );
var parseOperation = require( './../lib/parse_operation.js' );
var runOperation = require( './../lib/run_operation.js' );
var parseOptions = require( './../lib/parse_options.js' );


// VARIABLES //

var LIMIT = 100;
var KEYS = {
	'/cart': 'id',
	'/saved': 'id',
	'/cart/*/parts': 'sku'
};
var ALL = {
	'read': [ '' ],
	'write': [ '' ],
	'arrayKeys': KEYS
};


// FUNCTIONS //

/**
* Creates an item.
*
* @private
* @param {(string|number)} id - ID
* @param {NonNegativeInteger} qty - quantity
* @returns {Object} item
*/
function item( id, qty ) {
	return {
		'id': id,
		'qty': qty
	};
}

/**
* Creates a state.
*
* @private
* @returns {Object} state
*/
function createState() {
	return {
		'title': 'Chart',
		'tags': [ 'a', 'b' ],
		'cart': [ item( 'milk', 1 ), item( 'eggs', 6 ), item( 7, 2 ) ],
		'saved': [ item( 'tea', 3 ) ]
	};
}

/**
* Runs an operation on a new state, and checks that the state does not change and that the undo patch works.
*
* @private
* @param {Object} t - test object
* @param {Array} args - values of `op`, `path`, `from` and `value`
* @param {Object} options - options
* @returns {Object} new state
*/
function run( t, args, options ) {
	var state;
	var out;

	state = createState();
	out = runOperation( state, parseOperation({
		'op': args[ 0 ],
		'path': args[ 1 ],
		'from': args[ 2 ],
		'value': args[ 3 ]
	}), parseOptions( options ), LIMIT );

	t.deepEqual( state, createState(), 'does not change the state' );
	t.deepEqual( apply( out.state, out.undo ).document, createState(), 'the undo patch works' );
	return out.state;
}

/**
* Checks that an operation fails.
*
* @private
* @param {Object} t - test object
* @param {Array} args - values of `op`, `path`, `from` and `value`
* @param {Array<string>} expected - expected code, path and message
* @param {Object} options - options
*/
function fails( t, args, expected, options ) {
	var operation = parseOperation({
		'op': args[ 0 ],
		'path': args[ 1 ],
		'from': args[ 2 ],
		'value': args[ 3 ]
	});
	t.throws( runOperation.bind( null, createState(), operation, parseOptions( options ), LIMIT ), {
		'name': 'AgentPatchError',
		'code': expected[ 0 ],
		'path': expected[ 1 ],
		'message': expected[ 2 ]
	}, args[ 0 ] + ' ' + args[ 1 ] + ': ' + expected[ 2 ] );
}


// TESTS //

tape( 'runOperation: main export is a function', function test( t ) {
	t.strictEqual( typeof runOperation, 'function', 'main export is a function' );
	t.end();
});

tape( 'runOperation: the function changes ordinary values', function test( t ) {
	t.strictEqual( run( t, [ 'replace', '/title', void 0, 'Table' ], ALL ).title, 'Table', 'replace' );
	t.strictEqual( run( t, [ 'add', '/title', void 0, null ], ALL ).title, null, 'add replaces a property' );
	t.deepEqual( run( t, [ 'add', '/tags/1', void 0, 'x' ], ALL ).tags, [ 'a', 'x', 'b' ], 'add' );
	t.deepEqual( run( t, [ 'add', '/tags/-', void 0, 'x' ], ALL ).tags, [ 'a', 'b', 'x' ], 'add at the end' );
	t.deepEqual( run( t, [ 'remove', '/tags/0' ], ALL ).tags, [ 'b' ], 'remove' );
	t.deepEqual( run( t, [ 'copy', '/tags/0', '/title' ], ALL ).tags, [ 'Chart', 'a', 'b' ], 'copy' );
	t.deepEqual( run( t, [ 'move', '/tags/1', '/tags/0' ], ALL ).tags, [ 'b', 'a' ], 'move' );
	t.deepEqual( run( t, [ 'replace', '', void 0, 5 ], ALL ), 5, 'replace the whole state' );
	t.deepEqual( run( t, [ 'add', '', void 0, 5 ], ALL ), 5, 'add the whole state' );
	t.deepEqual( run( t, [ 'test', '/tags', void 0, [ 'a', 'b' ] ], ALL ), createState(), 'test' );
	t.end();
});

tape( 'runOperation: the function changes items by ID', function test( t ) {
	t.deepEqual( run( t, [ 'replace', '/cart/eggs/qty', void 0, 12 ], ALL ).cart[ 1 ], item( 'eggs', 12 ), 'replace a field' );
	t.deepEqual( run( t, [ 'replace', '/cart/7', void 0, item( 7, 9 ) ], ALL ).cart[ 2 ], item( 7, 9 ), 'replace an item' );
	t.deepEqual( run( t, [ 'remove', '/cart/milk' ], ALL ).cart, [ item( 'eggs', 6 ), item( 7, 2 ) ], 'remove' );
	t.deepEqual( run( t, [ 'add', '/cart/0', void 0, item( '0', 4 ) ], ALL ).cart[ 3 ], item( '0', 4 ), 'add at the end, even if the ID looks like a position' );
	t.deepEqual( run( t, [ 'test', '/cart/eggs', void 0, item( 'eggs', 6 ) ], ALL ), createState(), 'test' );
	t.end();
});

tape( 'runOperation: the function changes whole lists', function test( t ) {
	t.deepEqual( run( t, [ 'replace', '/cart', void 0, {
		'rice': item( 'rice', 1 ),
		'eggs': item( 'eggs', 1 ),
		'milk': item( 'milk', 1 )
	} ], ALL ).cart, [ item( 'milk', 1 ), item( 'eggs', 1 ), item( 'rice', 1 ) ], 'replace' );

	t.deepEqual( run( t, [ 'add', '/cart', void 0, {
		'rice': item( 'rice', 1 ),
		'eggs': item( 'eggs', 1 )
	} ], ALL ).cart, [ item( 'eggs', 1 ), item( 'rice', 1 ) ], 'add replaces the list and keeps the order' );

	t.deepEqual( run( t, [ 'test', '/cart', void 0, {
		'7': item( 7, 2 ),
		'eggs': item( 'eggs', 6 ),
		'milk': item( 'milk', 1 )
	} ], ALL ), createState(), 'test ignores the order' );

	t.deepEqual( run( t, [ 'add', '/cart/eggs/parts', void 0, {
		'x': {
			'sku': 'x'
		}
	} ], ALL ).cart[ 1 ].parts, [
		{
			'sku': 'x'
		}
	], 'add a list inside an item' );
	t.end();
});

tape( 'runOperation: items can be copied and moved to another list', function test( t ) {
	var out;

	out = run( t, [ 'move', '/saved/milk', '/cart/milk' ], ALL );
	t.deepEqual( out.saved, [ item( 'tea', 3 ), item( 'milk', 1 ) ], 'adds the item' );
	t.deepEqual( out.cart, [ item( 'eggs', 6 ), item( 7, 2 ) ], 'removes the item' );

	out = run( t, [ 'copy', '/saved', '/cart' ], ALL );
	t.deepEqual( out.saved, createState().cart, 'copies a whole list in the stored order' );

	out = run( t, [ 'copy', '/backup', '/cart' ], ALL );
	t.deepEqual( out.backup, createState().cart, 'a copy outside `arrayKeys` is still an array' );
	t.end();
});

tape( 'runOperation: moving a value to the same place changes nothing', function test( t ) {
	t.deepEqual( run( t, [ 'move', '/cart/milk', '/cart/milk' ], ALL ), createState(), 'the item keeps its position' );
	fails( t, [ 'move', '/cart/rice', '/cart/rice' ], [ 'NOT_FOUND', '/cart/rice', 'no item has this ID' ], ALL );
	t.end();
});

tape( 'runOperation: the function uses the new state for `path` in `move`', function test( t ) {
	var options;
	var state;
	var out;

	// After the removal, `/rows/1` is the array `[ 'a' ]` and not the object:
	state = {
		'rows': [ 'x', {}, [ 'a' ] ]
	};
	out = runOperation( state, parseOperation({
		'op': 'move',
		'from': '/rows/0',
		'path': '/rows/1/0'
	}), parseOptions({
		'read': [ '/rows/*' ],
		'write': [ '/rows/*' ]
	}), LIMIT );
	t.deepEqual( out.state.rows, [ {}, [ 'x', 'a' ] ], 'moves the value as in RFC 6902, section 4.4' );

	options = parseOptions({
		'read': [ '/rows/*' ],
		'write': [ '/rows/*', '/rows/*/0' ]
	});
	t.throws( runOperation.bind( null, state, parseOperation({
		'op': 'move',
		'from': '/rows/0',
		'path': '/rows/1/0'
	}), options, LIMIT ), {
		'code': 'WRITE_DENIED',
		'path': '/rows/1/0'
	}, 'the array check uses the new state' );
	t.end();
});

tape( 'runOperation: an item can be moved into the item after it', function test( t ) {
	var out;

	// Once `milk` is removed, `eggs` has the old position of `milk`:
	out = run( t, [ 'move', '/cart/eggs/gift', '/cart/milk' ], ALL );
	t.deepEqual( out.cart, [
		{
			'id': 'eggs',
			'qty': 6,
			'gift': item( 'milk', 1 )
		},
		item( 7, 2 )
	], 'moves the item' );
	t.end();
});

tape( 'runOperation: the function checks permissions first', function test( t ) {
	var message = 'you may not write to this path. Allowed: /tags/**';
	var options = {
		'read': [ '/tags/**' ],
		'write': [ '/tags/**' ]
	};
	fails( t, [ 'remove', '/title' ], [ 'WRITE_DENIED', '/title', message ], options );
	fails( t, [ 'remove', '/missing' ], [ 'WRITE_DENIED', '/missing', message ], options );
	fails( t, [ 'copy', '/tags/-', '/title' ], [ 'READ_DENIED', '/title', 'you may not read this path. Allowed: /tags/**' ], options );
	fails( t, [ 'test', '/title', void 0, 'Chart' ], [ 'READ_DENIED', '/title', 'you may not read this path. Allowed: /tags/**' ], options );
	t.end();
});

tape( 'runOperation: the function protects named array positions', function test( t ) {
	var message = 'you may not add or remove items in this array, only replace them';
	var options = {
		'read': [ '/tags/0', '/title' ],
		'write': [ '/tags/0', '/title' ]
	};
	fails( t, [ 'remove', '/tags/0' ], [ 'WRITE_DENIED', '/tags/0', message ], options );
	fails( t, [ 'add', '/tags/0', void 0, 'x' ], [ 'WRITE_DENIED', '/tags/0', message ], options );
	fails( t, [ 'copy', '/tags/0', '/title' ], [ 'WRITE_DENIED', '/tags/0', message ], options );
	fails( t, [ 'move', '/title', '/tags/0' ], [ 'WRITE_DENIED', '/tags/0', message ], options );
	t.deepEqual( run( t, [ 'replace', '/tags/0', void 0, 'x' ], options ).tags, [ 'x', 'b' ], 'replace still works' );
	t.end();
});

tape( 'runOperation: the function throws an error if a path does not exist', function test( t ) {
	var noPath = 'this path does not exist';
	var noItem = 'no item has this ID';
	var noParent = 'there is no object or array to add to, or the position is not valid';

	fails( t, [ 'remove', '/a' ], [ 'NOT_FOUND', '/a', noPath ], ALL );
	fails( t, [ 'replace', '/a', void 0, 1 ], [ 'NOT_FOUND', '/a', noPath ], ALL );
	fails( t, [ 'replace', '/tags/-', void 0, 1 ], [ 'NOT_FOUND', '/tags/-', noPath ], ALL );
	fails( t, [ 'test', '/tags/2', void 0, 1 ], [ 'NOT_FOUND', '/tags/2', noPath ], ALL );
	fails( t, [ 'copy', '/b', '/a' ], [ 'NOT_FOUND', '/a', noPath ], ALL );
	fails( t, [ 'copy', '/b', '/tags/length' ], [ 'NOT_FOUND', '/tags/length', noPath ], ALL );
	fails( t, [ 'remove', '/cart/rice' ], [ 'NOT_FOUND', '/cart/rice', noItem ], ALL );
	fails( t, [ 'replace', '/cart/0', void 0, item( '0', 1 ) ], [ 'NOT_FOUND', '/cart/0', noItem ], ALL );
	fails( t, [ 'add', '/cart/rice/qty', void 0, 1 ], [ 'NOT_FOUND', '/cart/rice', noItem ], ALL );
	fails( t, [ 'add', '/a/b', void 0, 1 ], [ 'NOT_FOUND', '/a/b', noParent ], ALL );
	fails( t, [ 'add', '/title/b', void 0, 1 ], [ 'NOT_FOUND', '/title/b', noParent ], ALL );
	fails( t, [ 'add', '/tags/5', void 0, 1 ], [ 'NOT_FOUND', '/tags/5', noParent ], ALL );
	fails( t, [ 'add', '/tags/01', void 0, 1 ], [ 'NOT_FOUND', '/tags/01', noParent ], ALL );
	t.end();
});

tape( 'runOperation: the function protects the ID of an item', function test( t ) {
	var mismatch = 'the item must be an object, and its `id` field must have the same ID as its path';
	var changed = 'the ID of an item cannot change. Remove the item and add a new one';

	fails( t, [ 'add', '/cart/eggs', void 0, item( 'eggs', 1 ) ], [ 'INVALID_ID', '/cart/eggs', 'an item with this ID already exists. Use `replace` to change it' ], ALL );
	fails( t, [ 'add', '/cart/rice', void 0, item( 'milk', 1 ) ], [ 'INVALID_ID', '/cart/rice', mismatch ], ALL );
	fails( t, [ 'add', '/cart/-', void 0, item( 'rice', 1 ) ], [ 'INVALID_ID', '/cart/-', mismatch ], ALL );
	fails( t, [ 'replace', '/cart/eggs', void 0, item( 'rice', 1 ) ], [ 'INVALID_ID', '/cart/eggs', mismatch ], ALL );
	fails( t, [ 'replace', '/cart/7', void 0, item( '7', 1 ) ], [ 'INVALID_ID', '/cart/7', 'the ID in the `id` field must stay a number' ], ALL );
	fails( t, [ 'copy', '/cart/rice', '/cart/eggs' ], [ 'INVALID_ID', '/cart/rice', mismatch ], ALL );
	fails( t, [ 'move', '/cart/rice', '/cart/eggs' ], [ 'INVALID_ID', '/cart/rice', mismatch ], ALL );
	fails( t, [ 'replace', '/cart/eggs/id', void 0, 'rice' ], [ 'INVALID_ID', '/cart/eggs/id', changed ], ALL );
	fails( t, [ 'add', '/cart/7/id', void 0, '7' ], [ 'INVALID_ID', '/cart/7/id', changed ], ALL );
	fails( t, [ 'remove', '/cart/eggs/id' ], [ 'INVALID_ID', '/cart/eggs/id', changed ], ALL );
	fails( t, [ 'copy', '/cart/eggs/id', '/title' ], [ 'INVALID_ID', '/cart/eggs/id', changed ], ALL );
	fails( t, [ 'move', '/title', '/cart/eggs/id' ], [ 'INVALID_ID', '/cart/eggs/id', changed ], ALL );
	t.deepEqual( run( t, [ 'replace', '/cart/eggs/id', void 0, 'eggs' ], ALL ), createState(), 'writing the same ID is fine' );
	t.end();
});

tape( 'runOperation: an ID field is ordinary data outside an ID-based list', function test( t ) {
	var out = runOperation( {
		'cart': {
			'eggs': item( 1, 6 )
		}
	}, parseOperation({
		'op': 'replace',
		'path': '/cart/eggs/id',
		'value': 2
	}), parseOptions( ALL ), LIMIT );
	t.deepEqual( out.state.cart.eggs, item( 2, 6 ), 'the state has an object and not a list' );
	t.end();
});

tape( 'runOperation: an item can have the name of the ID field as its ID', function test( t ) {
	var out = runOperation( [ item( 'id', 1 ) ], parseOperation({
		'op': 'remove',
		'path': '/id'
	}), parseOptions({
		'write': [ '/*' ],
		'arrayKeys': {
			'': 'id'
		}
	}), LIMIT );
	t.deepEqual( out.state, [], 'removes the item' );
	t.end();
});

tape( 'runOperation: a copied or moved list must have valid IDs', function test( t ) {
	fails( t, [ 'copy', '/saved', '/tags' ], [ 'INVALID_ID', '/saved', 'item at position 0 has no valid ID in its `id` field' ], ALL );
	fails( t, [ 'move', '/cart/eggs/parts', '/saved' ], [ 'INVALID_ID', '/cart/eggs/parts', 'item at position 0 has no valid ID in its `sku` field' ], ALL );
	t.end();
});

tape( 'runOperation: new values cannot use an array for a list', function test( t ) {
	fails( t, [ 'replace', '/cart', void 0, [] ], [ 'INVALID_ID', '/cart', 'this list must be an object, with the ID of each item as its key' ], ALL );
	t.end();
});

tape( 'runOperation: inserting in an ordinary array does not use the value which is there now', function test( t ) {
	var out = runOperation( {
		'groups': [
			{
				'users': [ item( 7, 1 ) ]
			}
		]
	}, parseOperation({
		'op': 'add',
		'path': '/groups/0',
		'value': {
			'users': {
				'7': item( '7', 2 )
			}
		}
	}), parseOptions({
		'read': [ '' ],
		'write': [ '' ],
		'arrayKeys': {
			'/groups/*/users': 'id'
		}
	}), LIMIT );
	t.deepEqual( out.state.groups[ 0 ].users, [ item( '7', 2 ) ], 'the new user can have another type of ID' );
	t.end();
});

tape( 'runOperation: a failed `test` does not reveal the value', function test( t ) {
	fails( t, [ 'test', '/title', void 0, 'x' ], [ 'TEST_FAILED', '/title', 'the value at this path is not equal to `value`' ], ALL );
	fails( t, [ 'test', '/cart/eggs/qty', void 0, '6' ], [ 'TEST_FAILED', '/cart/eggs/qty', 'the value at this path is not equal to `value`' ], ALL );
	t.end();
});

tape( 'runOperation: `copy` cannot add more values than allowed', function test( t ) {
	var operation;
	var options;
	var state;
	var out;

	operation = parseOperation({
		'op': 'copy',
		'from': '/tags',
		'path': '/backup'
	});
	options = parseOptions({
		'read': [ '' ],
		'write': [ '' ],
		'maxCopiedValues': 500
	});
	state = createState();
	out = runOperation( state, operation, options, 3 );

	t.strictEqual( out.copied, 3, 'counts the array and its two items' );
	t.throws( runOperation.bind( null, state, operation, options, 2 ), {
		'name': 'AgentPatchError',
		'code': 'LIMIT_EXCEEDED',
		'path': '/backup',
		'message': 'this patch copies too many values. The limit is 500'
	}, 'throws an error for one value too many' );
	t.end();
});

tape( 'runOperation: other operations do not count as copies', function test( t ) {
	var ops;
	var out;
	var i;

	ops = [ 'add', 'remove', 'replace', 'move', 'test' ];

	for ( i = 0; i < ops.length; i++ ) {
		out = runOperation( createState(), parseOperation({
			'op': ops[ i ],
			'from': '/tags',
			'path': '/title',
			'value': 'Chart'
		}), parseOptions( ALL ), 0 );
		t.strictEqual( out.copied, 0, ops[ i ] );
	}
	t.end();
});

tape( 'runOperation: `copy` and `move` cannot make the state too deep', function test( t ) {
	var limits;
	var ops;
	var i;

	ops = [ 'copy', 'move' ];

	// The limit for `copy` does not stop the check for `move`:
	limits = [ LIMIT, 0 ];

	for ( i = 0; i < ops.length; i++ ) {
		t.throws( runOperation.bind( null, createState(), parseOperation({
			'op': ops[ i ],
			'from': '/tags',
			'path': '/a'.repeat( 1000 )
		}), parseOptions( ALL ), limits[ i ] ), {
			'code': 'INVALID_PATCH',
			'message': 'the state would be more than 1,000 levels deep'
		}, ops[ i ] );
	}
	t.end();
});

tape( 'runOperation: `move` does not duplicate the value, so that many moves do not fill the memory', function test( t ) {
	var state;
	var out;

	state = createState();
	out = runOperation( state, parseOperation({
		'op': 'move',
		'from': '/cart',
		'path': '/title'
	}), parseOptions( ALL ), LIMIT );

	t.strictEqual( out.state.title, state.cart, 'the new state shares the value' );
	t.strictEqual( out.undo[ out.undo.length - 1 ].value, state.cart, 'the undo patch shares the value' );
	t.end();
});
