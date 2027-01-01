'use strict';

// MODULES //

var tape = require( 'tape' );
var parseOperation = require( './../lib/parse_operation.js' );


// FUNCTIONS //

/**
* Creates an operation which uses every field.
*
* @private
* @param {*} op - name of the operation
* @param {*} path - value of `path`
* @param {*} from - value of `from`
* @param {*} value - value of `value`
* @returns {Object} operation
*/
function create( op, path, from, value ) {
	return {
		'op': op,
		'path': path,
		'from': from,
		'value': value
	};
}

/**
* Checks that an operation is rejected.
*
* @private
* @param {Object} t - test object
* @param {*} operation - operation
* @param {(string|null)} path - expected path
* @param {string} message - expected message
*/
function rejects( t, operation, path, message ) {
	t.throws( parseOperation.bind( null, operation ), {
		'name': 'AgentPatchError',
		'code': 'INVALID_PATCH',
		'path': path,
		'message': message
	}, 'throws: ' + message );
}


// TESTS //

tape( 'parseOperation: main export is a function', function test( t ) {
	t.strictEqual( typeof parseOperation, 'function', 'main export is a function' );
	t.end();
});

tape( 'parseOperation: the function returns only the fields which the operation uses', function test( t ) {
	var ops;
	var i;

	ops = [ 'add', 'replace', 'test' ];

	for ( i = 0; i < ops.length; i++ ) {
		t.deepEqual( parseOperation( create( ops[ i ], '/a~1b/eggs', '/c', 5 ) ), {
			'op': ops[ i ],
			'path': [ 'a/b', 'eggs' ],
			'value': 5
		}, ops[ i ] );
	}
	ops = [ 'move', 'copy' ];

	for ( i = 0; i < ops.length; i++ ) {
		t.deepEqual( parseOperation( create( ops[ i ], '/a', '/b/0', 5 ) ), {
			'op': ops[ i ],
			'path': [ 'a' ],
			'from': [ 'b', '0' ]
		}, ops[ i ] );
	}
	t.deepEqual( parseOperation( create( 'remove', '/a', '/b', 5 ) ), {
		'op': 'remove',
		'path': [ 'a' ]
	}, 'remove' );
	t.end();
});

tape( 'parseOperation: the function ignores fields which the operation does not use (RFC 6902, section 4)', function test( t ) {
	t.doesNotThrow( parseOperation.bind( null, create( 'remove', '/a', 5, NaN ) ), '`remove` ignores `from` and `value`' );
	t.doesNotThrow( parseOperation.bind( null, create( 'add', '/a', 5, 1 ) ), '`add` ignores `from`' );
	t.doesNotThrow( parseOperation.bind( null, create( 'copy', '/a', '/b', NaN ) ), '`copy` ignores `value`' );
	t.end();
});

tape( 'parseOperation: `null` and `false` are values', function test( t ) {
	t.strictEqual( parseOperation( create( 'add', '/a', void 0, null ) ).value, null, 'null' );
	t.strictEqual( parseOperation( create( 'add', '/a', void 0, false ) ).value, false, 'false' );
	t.end();
});

tape( 'parseOperation: the function throws an error if not provided an object', function test( t ) {
	var values;
	var i;

	values = [ 'remove', 5, null, void 0, [], [ 'remove', '/a' ] ];

	for ( i = 0; i < values.length; i++ ) {
		rejects( t, values[ i ], null, 'operation must be an object' );
	}
	t.end();
});

tape( 'parseOperation: the function throws an error if `op` is not valid', function test( t ) {
	var ops;
	var i;

	ops = [ 'Add', 'delete', 'assert', '', 'toString', 5, null, void 0, [ 'add' ] ];

	for ( i = 0; i < ops.length; i++ ) {
		rejects( t, create( ops[ i ], '/a', '/b', 1 ), null, '`op` must be `add`, `remove`, `replace`, `move`, `copy` or `test`' );
	}
	t.end();
});

tape( 'parseOperation: the function throws an error if `path` or `from` is not a JSON Pointer', function test( t ) {
	var values;
	var i;

	values = [ void 0, null, 5, [ 'a' ] ];

	for ( i = 0; i < values.length; i++ ) {
		rejects( t, create( 'remove', values[ i ] ), null, '`path` must be a string' );
		rejects( t, create( 'copy', '/a', values[ i ] ), null, '`from` must be a string' );
	}
	values = [ 'a', 'a/b', '#/a', '/~', '/a~2' ];

	for ( i = 0; i < values.length; i++ ) {
		rejects( t, create( 'remove', values[ i ] ), values[ i ], '`path` must be empty or start with `/`, and each `~` in it must be followed by `0` or `1`' );
		rejects( t, create( 'move', '/a', values[ i ] ), values[ i ], '`from` must be empty or start with `/`, and each `~` in it must be followed by `0` or `1`' );
	}
	t.end();
});

tape( 'parseOperation: the function throws an error if `path` or `from` has a forbidden key', function test( t ) {
	var values;
	var i;

	values = [ '/__proto__/admin', '/a/constructor', '/a/0/prototype' ];

	for ( i = 0; i < values.length; i++ ) {
		rejects( t, create( 'add', values[ i ], void 0, 1 ), values[ i ], '`path` must not contain `__proto__`, `constructor` or `prototype`' );
		rejects( t, create( 'copy', '/a', values[ i ] ), values[ i ], '`from` must not contain `__proto__`, `constructor` or `prototype`' );
	}
	t.end();
});

tape( 'parseOperation: the function throws an error if the value is missing or not safe', function test( t ) {
	rejects( t, create( 'add', '/a' ), '/a', '`value` is missing' );
	rejects( t, create( 'test', '/a' ), '/a', '`value` is missing' );
	rejects( t, create( 'replace', '/a', void 0, NaN ), null, '`value` must only contain JSON values' );
	rejects( t, create( 'add', '/a', void 0, JSON.parse( '{"__proto__":1}' ) ), null, '`value` must not contain the keys `__proto__`, `constructor` or `prototype`' );
	t.end();
});

tape( 'parseOperation: the level of the path counts for the value', function test( t ) {
	t.doesNotThrow( parseOperation.bind( null, create( 'add', '/a'.repeat( 1000 ), void 0, 1 ) ), 'accepts 1,000 levels' );
	rejects( t, create( 'add', '/a'.repeat( 1000 ), void 0, [ 1 ] ), null, '`value` is more than 1,000 levels deep' );
	t.end();
});

tape( 'parseOperation: the function throws an error if the whole state would be removed', function test( t ) {
	rejects( t, create( 'remove', '' ), '', 'the whole state cannot be removed' );
	t.doesNotThrow( parseOperation.bind( null, create( 'remove', '/' ) ), 'accepts an empty key' );
	t.end();
});

tape( 'parseOperation: the function throws an error if a value would be moved into itself (RFC 6902, section 4.4)', function test( t ) {
	rejects( t, create( 'move', '/a/b', '/a' ), '/a/b', 'a value cannot be moved into itself' );
	rejects( t, create( 'move', '/a/b/c', '/a' ), '/a/b/c', 'a value cannot be moved into itself' );
	rejects( t, create( 'move', '/a', '' ), '/a', 'a value cannot be moved into itself' );
	t.doesNotThrow( parseOperation.bind( null, create( 'move', '/ab', '/a' ) ), 'accepts a similar key' );
	t.doesNotThrow( parseOperation.bind( null, create( 'move', '/a', '/a' ) ), 'accepts the same place' );
	t.doesNotThrow( parseOperation.bind( null, create( 'move', '/a', '/a/b' ) ), 'accepts the parent' );
	t.doesNotThrow( parseOperation.bind( null, create( 'copy', '/a/b', '/a' ) ), 'accepts a copy' );
	t.end();
});

tape( 'parseOperation: an error never contains the value', function test( t ) {
	try {
		parseOperation( create( 'add', '/a', void 0, [ 'secret', NaN ] ) );
		t.fail( 'should throw' );
	} catch ( error ) {
		t.strictEqual( JSON.stringify( error ).includes( 'secret' ), false, 'does not contain the value' );
	}
	t.end();
});

tape( 'parseOperation: the function does not change the operation', function test( t ) {
	var operation = Object.freeze( create( 'add', '/a', void 0, Object.freeze( [ 1 ] ) ) );
	t.doesNotThrow( parseOperation.bind( null, operation ), 'accepts a frozen operation' );
	t.end();
});
