'use strict';

// MODULES //

var apply = require( 'atomic-json-patch' ).apply;
var tape = require( 'tape' );
var safeApply = require( './../lib/safe_apply.js' );


// VARIABLES //

var OPTIONS = {
	'read': [ '/cart/**' ],
	'write': [ '/cart/**' ],
	'arrayKeys': {
		'/cart/items': 'id'
	}
};


// FUNCTIONS //

/**
* Creates an item.
*
* @private
* @param {string} id - ID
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
* Creates an operation.
*
* @private
* @param {string} op - name of the operation
* @param {string} path - value of `path`
* @param {*} value - value of `value`, or of `from` for `copy` and `move`
* @returns {Object} operation
*/
function create( op, path, value ) {
	var out = {
		'op': op,
		'path': path
	};
	if ( op === 'copy' || op === 'move' ) {
		out.from = value;
	} else if ( op !== 'remove' ) {
		out.value = value;
	}
	return out;
}

/**
* Creates a state.
*
* @private
* @returns {Object} state
*/
function createState() {
	return {
		'cart': {
			'items': [ item( 'milk', 1 ), item( 'bread', 2 ), item( 'eggs', 6 ) ]
		},
		'user': {
			'role': 'customer'
		}
	};
}

/**
* Freezes a value and everything inside it.
*
* @private
* @param {*} value - value
* @returns {*} value
*/
function freeze( value ) {
	var values;
	var i;

	if ( typeof value !== 'object' || value === null ) {
		return value;
	}
	values = Object.values( value );

	for ( i = 0; i < values.length; i++ ) {
		freeze( values[ i ] );
	}
	return Object.freeze( value );
}


// TESTS //

tape( 'safeApply: main export is a function', function test( t ) {
	t.strictEqual( typeof safeApply, 'function', 'main export is a function' );
	t.end();
});

tape( 'safeApply: the function applies every operation in order', function test( t ) {
	var result;
	var state;
	var patch;

	state = freeze( createState() );
	patch = freeze([
		create( 'test', '/cart/items/eggs/qty', 6 ),
		create( 'remove', '/cart/items/milk' ),
		create( 'replace', '/cart/items/eggs/qty', 12 ),
		create( 'add', '/cart/items/rice', item( 'rice', 1 ) ),
		create( 'replace', '/cart/items/rice/qty', 3 )
	]);
	result = safeApply( state, patch, freeze( OPTIONS ) );

	t.deepEqual( Object.keys( result ), [ 'ok', 'state', 'undo' ], 'has the expected fields' );
	t.strictEqual( result.ok, true, 'works' );
	t.deepEqual( result.state.cart.items, [ item( 'bread', 2 ), item( 'eggs', 12 ), item( 'rice', 3 ) ], 'removing `milk` does not shift the edit of `eggs`' );
	t.strictEqual( result.state.user, state.user, 'shares unchanged parts' );
	t.deepEqual( apply( result.state, result.undo ).document, state, 'the undo patch gives the old state back' );
	t.end();
});

tape( 'safeApply: an empty patch changes nothing', function test( t ) {
	var state = createState();
	t.deepEqual( safeApply( state, [], {} ), {
		'ok': true,
		'state': state,
		'undo': []
	}, 'returns the same state' );
	t.end();
});

tape( 'safeApply: a patch applies completely or not at all', function test( t ) {
	var result;
	var state;

	state = createState();
	result = safeApply( state, [
		create( 'remove', '/cart/items/milk' ),
		create( 'replace', '/user/role', 'admin' ),
		create( 'remove', '/cart/items/eggs' )
	], OPTIONS );

	t.deepEqual( result, {
		'ok': false,
		'errors': [
			{
				'code': 'WRITE_DENIED',
				'operation': 1,
				'path': '/user/role',
				'message': 'you may not write to this path. Allowed: /cart/**'
			}
		]
	}, 'returns the first error, and no state' );
	t.deepEqual( state, createState(), 'does not change the state' );
	t.end();
});

tape( 'safeApply: every operation is checked before the first one runs', function test( t ) {
	var result = safeApply( createState(), [
		create( 'replace', '/user/role', 'admin' ),
		create( 'delete', '/cart/items/milk' )
	], OPTIONS );
	t.strictEqual( result.errors[ 0 ].code, 'INVALID_PATCH', 'finds the operation which is not valid first' );
	t.strictEqual( result.errors[ 0 ].operation, 1, 'has its position' );
	t.end();
});

tape( 'safeApply: the function returns an error if the patch is not an array', function test( t ) {
	var values;
	var i;

	values = [ '[]', 5, null, void 0, {}, create( 'remove', '/cart' ) ];

	for ( i = 0; i < values.length; i++ ) {
		t.deepEqual( safeApply( createState(), values[ i ], OPTIONS ), {
			'ok': false,
			'errors': [
				{
					'code': 'INVALID_PATCH',
					'operation': null,
					'path': null,
					'message': 'patch must be an array of operations'
				}
			]
		}, 'value ' + i );
	}
	t.end();
});

tape( 'safeApply: the copy limit is for the whole patch', function test( t ) {
	var options;
	var result;

	// Each copy adds 3 values: the item, its ID and its quantity.
	options = {
		'read': [ '' ],
		'write': [ '' ],
		'maxCopiedValues': 6
	};
	result = safeApply( createState(), [
		create( 'copy', '/a', '/cart/items/0' ),
		create( 'copy', '/b', '/cart/items/0' )
	], options );
	t.strictEqual( result.ok, true, 'accepts 6 values' );

	result = safeApply( createState(), [
		create( 'copy', '/a', '/cart/items/0' ),
		create( 'copy', '/b', '/cart/items/0' ),
		create( 'copy', '/c', '/user/role' )
	], options );
	t.deepEqual( result.errors, [
		{
			'code': 'LIMIT_EXCEEDED',
			'operation': 2,
			'path': '/c',
			'message': 'this patch copies too many values. The limit is 6'
		}
	], 'rejects one more' );
	t.end();
});

tape( 'safeApply: a patch which doubles a value again and again is stopped', function test( t ) {
	var patch;
	var i;

	patch = [];

	for ( i = 0; i < 100; i++ ) {
		patch.push( create( 'copy', '/a/x' + i, '/a' ) );
	}
	t.strictEqual( safeApply( {
		'a': {}
	}, patch, {
		'read': [ '/a' ],
		'write': [ '/a' ]
	}).errors[ 0 ].code, 'LIMIT_EXCEEDED', 'returns an error with the default limit' );
	t.end();
});

tape( 'safeApply: changing the patch later does not change the new state', function test( t ) {
	var result;
	var value;

	value = item( 'rice', 1 );
	result = safeApply( createState(), [ create( 'add', '/cart/items/rice', value ) ], OPTIONS );
	value.qty = 100;

	t.strictEqual( result.state.cart.items[ 3 ].qty, 1, 'the state has its own copy' );
	t.end();
});

tape( 'safeApply: the function throws an error if the options are not valid', function test( t ) {
	t.throws( safeApply.bind( null, createState(), [] ), TypeError, 'no options' );
	t.throws( safeApply.bind( null, createState(), [], {
		'read': '/cart'
	}), TypeError, '`read` is not an array' );
	t.end();
});

tape( 'safeApply: the function throws an error if the state is not valid, even if the patch is not valid either', function test( t ) {
	var state;

	t.throws( safeApply.bind( null, {
		'created': new Date()
	}, null, {} ), {
		'name': 'AgentPatchError',
		'code': 'INVALID_STATE',
		'path': '/created'
	}, 'not JSON' );

	state = createState();
	state.cart.items.push( item( 'eggs', 1 ) );

	t.throws( safeApply.bind( null, state, [ create( 'remove', '/user/role' ) ], OPTIONS ), {
		'name': 'AgentPatchError',
		'code': 'INVALID_ID',
		'path': '/cart/items'
	}, 'duplicate ID' );
	t.end();
});

tape( 'safeApply: an error never contains a value from the state', function test( t ) {
	var results;

	results = [
		safeApply( createState(), [ create( 'test', '/cart/items/eggs/qty', 7 ) ], OPTIONS ),
		safeApply( createState(), [ create( 'test', '/user/role', 'admin' ) ], OPTIONS ),
		safeApply( createState(), [ create( 'copy', '/cart/role', '/user/role' ) ], OPTIONS )
	];
	t.strictEqual( JSON.stringify( results ).includes( 'customer' ), false, 'does not contain the role' );
	t.strictEqual( results[ 0 ].errors[ 0 ].message, 'the value at this path is not equal to `value`', 'does not say the quantity' );
	t.end();
});

tape( 'safeApply: an error which is not about the patch is not hidden', function test( t ) {
	var operation = create( 'remove', '/cart' );

	Object.defineProperty( operation, 'path', {
		'get': function get() {
			throw new RangeError( 'bug' );
		}
	});
	t.throws( safeApply.bind( null, createState(), [ operation ], OPTIONS ), RangeError, 'throws the original error' );
	t.end();
});

tape( 'safeApply: the validator decides if the new state is accepted', function test( t ) {
	var options;
	var result;
	var state;

	options = Object.assign( {}, OPTIONS );
	options.validate = validate;
	state = createState();

	result = safeApply( state, [
		create( 'remove', '/cart/items/milk' ),
		create( 'replace', '/cart/items/eggs/qty', 'lots' ),
		create( 'add', '/cart/items/rice', item( 'rice', 1.5 ) )
	], options );

	t.deepEqual( result, {
		'ok': false,
		'errors': [
			{
				'code': 'VALIDATION_FAILED',
				'operation': null,
				'path': '/cart/items/eggs/qty',
				'message': 'must be a whole number'
			},
			{
				'code': 'VALIDATION_FAILED',
				'operation': null,
				'path': '/cart/items/rice/qty',
				'message': 'must be a whole number'
			}
		]
	}, 'returns every problem, with the IDs from the new state' );
	t.deepEqual( state, createState(), 'does not change the state' );

	result = safeApply( state, [ create( 'replace', '/cart/items/eggs/qty', 12 ) ], options );
	t.strictEqual( result.ok, true, 'accepts a valid state' );
	t.deepEqual( result.state.cart.items[ 2 ], item( 'eggs', 12 ), 'changes of the validator are not saved' );
	t.end();

	function validate( next ) {
		var out;
		var i;

		out = [];

		for ( i = 0; i < next.cart.items.length; i++ ) {
			if ( !Number.isInteger( next.cart.items[ i ].qty ) ) {
				out.push({
					'path': '/cart/items/' + i + '/qty',
					'message': 'must be a whole number'
				});
			}
			next.cart.items[ i ].checked = true;
		}
		return out;
	}
});

tape( 'safeApply: the validator does not run if an operation fails', function test( t ) {
	var options = Object.assign( {}, OPTIONS );
	options.validate = validate;

	t.strictEqual( safeApply( createState(), [ create( 'remove', '/user' ) ], options ).errors[ 0 ].code, 'WRITE_DENIED', 'returns the first error' );
	t.end();

	function validate() {
		t.fail( 'should not run' );
		return [];
	}
});

tape( 'safeApply: the function returns an error if the state changed after the model read it', function test( t ) {
	var options;
	var patch;

	options = Object.assign( {}, OPTIONS );
	options.baseVersion = 12;
	options.currentVersion = 13;
	patch = [ create( 'remove', '/cart/items/milk' ) ];

	t.deepEqual( safeApply( createState(), patch, options ), {
		'ok': false,
		'errors': [
			{
				'code': 'STALE_VERSION',
				'operation': null,
				'path': null,
				'message': 'the state changed after you read it. Write a new patch for the new state'
			}
		]
	}, 'returns an error' );
	t.strictEqual( safeApply( createState(), null, options ).errors[ 0 ].code, 'STALE_VERSION', 'the version is checked before the patch' );

	options.currentVersion = 12;
	t.strictEqual( safeApply( createState(), patch, options ).ok, true, 'works with the same version' );
	t.end();
});
