'use strict';

// MODULES //

var tape = require( 'tape' );
var createView = require( './../lib/create_view.js' );


// FUNCTIONS //

/**
* Creates a state with public and private values.
*
* @private
* @returns {Object} state
*/
function createState() {
	return {
		'cart': {
			'items': [
				{
					'id': 'milk',
					'qty': 1,
					'cost': 0.5
				},
				{
					'id': 'eggs',
					'qty': 6,
					'cost': 2
				}
			],
			'total': 9
		},
		'tags': [ 'a', 'b', 'c' ],
		'user': {
			'name': 'Ana',
			'role': 'customer'
		}
	};
}

/**
* Returns the view of the test state.
*
* @private
* @param {Array<string>} read - paths the model may read
* @returns {*} view
*/
function view( read ) {
	return createView( createState(), {
		'read': read,
		'arrayKeys': {
			'/cart/items': 'id'
		}
	});
}


// TESTS //

tape( 'createView: main export is a function', function test( t ) {
	t.strictEqual( typeof createView, 'function', 'main export is a function' );
	t.end();
});

tape( 'createView: the function returns only what `read` allows, with lists as objects', function test( t ) {
	var expected = {
		'cart': {
			'items': {
				'milk': {
					'id': 'milk',
					'qty': 1,
					'cost': 0.5
				},
				'eggs': {
					'id': 'eggs',
					'qty': 6,
					'cost': 2
				}
			},
			'total': 9
		}
	};
	t.deepEqual( view( [ '/cart/**' ] ), expected, 'everything below a path' );
	t.deepEqual( view( [ '/cart' ] ), expected, 'path with everything below it' );
	t.end();
});

tape( 'createView: the function returns single fields', function test( t ) {
	var expected = {
		'cart': {
			'items': {
				'milk': {
					'qty': 1
				},
				'eggs': {
					'qty': 6
				}
			}
		},
		'user': {
			'name': 'Ana'
		}
	};
	t.deepEqual( view( [ '/cart/items/*/qty', '/user/name' ] ), expected, 'returns expected value' );
	t.end();
});

tape( 'createView: the function returns a single item of an ID-based list', function test( t ) {
	var expected = {
		'cart': {
			'items': {
				'eggs': {
					'id': 'eggs',
					'qty': 6,
					'cost': 2
				}
			}
		}
	};
	t.deepEqual( view( [ '/cart/items/eggs' ] ), expected, 'leaves out the other items' );
	t.deepEqual( view( [ '/cart/items/1' ] ), {
		'cart': {
			'items': {}
		}
	}, 'does not accept a position' );
	t.end();
});

tape( 'createView: items of an ordinary array keep their position', function test( t ) {
	t.deepEqual( view( [ '/tags/1' ] ), {
		'tags': [ null, 'b', null ]
	}, 'hidden items are null' );
	t.deepEqual( view( [ '/tags' ] ), {
		'tags': [ 'a', 'b', 'c' ]
	}, 'whole array' );
	t.end();
});

tape( 'createView: nothing is readable by default', function test( t ) {
	t.strictEqual( createView( createState(), {} ), null, 'no options' );
	t.strictEqual( view( [] ), null, 'no paths' );
	t.strictEqual( createView( createState(), {
		'write': [ '/**' ]
	}), null, 'write does not include read' );
	t.end();
});

tape( 'createView: a path which does not exist shows nothing else', function test( t ) {
	t.deepEqual( view( [ '/missing/a' ] ), {}, 'unknown property' );
	t.deepEqual( view( [ '/user/missing' ] ), {
		'user': {}
	}, 'shows that the parent exists' );
	t.deepEqual( view( [ '/user/name/first' ] ), {
		'user': {}
	}, 'does not show a text whose parts would be readable' );
	t.end();
});

tape( 'createView: the whole state can be readable', function test( t ) {
	var all = view( [ '' ] );
	t.deepEqual( Object.keys( all ), [ 'cart', 'tags', 'user' ], 'returns every property' );
	t.deepEqual( all, view( [ '/**' ] ), 'gives the same result as `/**`' );
	t.strictEqual( all.cart.items.eggs.qty, 6, 'changes lists to objects' );
	t.end();
});

tape( 'createView: the state can be any JSON value', function test( t ) {
	var options;
	var values;
	var i;

	options = {
		'read': [ '' ]
	};
	values = [ 'a', '', 0, 1.5, true, false, null, [], {}, [ [ 1 ], null ] ];

	for ( i = 0; i < values.length; i++ ) {
		t.deepEqual( createView( values[ i ], options ), values[ i ], 'returns ' + JSON.stringify( values[ i ] ) );
	}
	t.end();
});

tape( 'createView: the state can be a list itself', function test( t ) {
	var state = [
		{
			'id': 'b',
			'secret': 1
		},
		{
			'id': 7,
			'secret': 2
		}
	];
	t.deepEqual( createView( state, {
		'read': [ '/*/id' ],
		'arrayKeys': {
			'': 'id'
		}
	}), {
		'7': {
			'id': 7
		},
		'b': {
			'id': 'b'
		}
	}, 'returns expected value' );
	t.end();
});

tape( 'createView: the function changes lists inside items', function test( t ) {
	var options;
	var state;

	state = {
		'orders': [
			{
				'id': 'o1',
				'items': [
					{
						'sku': 'milk',
						'tags': [ 'x' ]
					}
				]
			}
		]
	};
	options = {
		'read': [ '/orders' ],
		'arrayKeys': {
			'/orders': 'id',
			'/orders/*/items': 'sku'
		}
	};
	t.deepEqual( createView( state, options ), {
		'orders': {
			'o1': {
				'id': 'o1',
				'items': {
					'milk': {
						'sku': 'milk',
						'tags': [ 'x' ]
					}
				}
			}
		}
	}, 'returns expected value' );
	t.end();
});

tape( 'createView: the view shares nothing with the state', function test( t ) {
	var state;
	var out;

	state = createState();
	out = createView( state, {
		'read': [ '' ]
	});
	out.cart.items[ 0 ].qty = 99;
	out.tags.push( 'd' );
	out.user.role = 'admin';
	t.deepEqual( state, createState(), 'changing the view does not change the state' );
	t.end();
});

tape( 'createView: keys which are not safe stay ordinary data', function test( t ) {
	var state;
	var out;

	state = JSON.parse( '{"a":{"__proto__":{"admin":true},"constructor":1}}' );
	out = createView( state, {
		'read': [ '/a' ]
	});
	t.strictEqual( JSON.stringify( out ), '{"a":{"__proto__":{"admin":true},"constructor":1}}', 'keeps the keys' );
	t.strictEqual( out.a.admin, void 0, 'does not change the prototype' );
	t.end();
});

tape( 'createView: an undefined property counts as absent', function test( t ) {
	var state = {
		'a': void 0,
		'b': [ void 0, 1 ]
	};
	t.deepEqual( Object.keys( createView( state, {
		'read': [ '' ]
	}) ), [ 'b' ], 'leaves the property out' );
	t.deepEqual( createView( state, {
		'read': [ '/b' ]
	}).b, [ null, 1 ], 'an undefined item is null, as in `JSON.stringify`' );
	t.end();
});

tape( 'createView: the function throws an error if a readable value is not JSON', function test( t ) {
	var values;
	var i;

	values = [
		NaN,
		Infinity,
		new Date(),
		new Map(),
		Symbol( 'a' ),
		BigInt( 1 ),
		function noop() {}
	];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( createView.bind( null, {
			'a': [ values[ i ] ]
		}, {
			'read': [ '/a' ]
		}), {
			'name': 'AgentPatchError',
			'code': 'INVALID_STATE',
			'path': '/a/0',
			'message': 'state contains a value which is not JSON'
		}, 'throws for value ' + i );
	}
	t.throws( createView.bind( null, {
		'a': new Date()
	}, {
		'read': [ '/a/b' ]
	}), /not JSON/, 'throws if only something inside the value is readable' );

	t.deepEqual( createView({
		'a': new Date(),
		'b': 1
	}, {
		'read': [ '/b' ]
	}), {
		'b': 1
	}, 'ignores a hidden value' );

	t.throws( createView.bind( null, void 0, {} ), /state must be a JSON value/, 'throws without a state' );
	t.end();
});

tape( 'createView: the function throws an error if the state is too deep or contains itself', function test( t ) {
	var options;
	var state;
	var i;

	options = {
		'read': [ '' ]
	};
	state = 1;

	for ( i = 0; i < 1000; i++ ) {
		state = [ state ];
	}
	t.ok( createView( state, options ), 'accepts 1,000 levels' );
	t.throws( createView.bind( null, [ state ], options ), {
		'name': 'AgentPatchError',
		'code': 'INVALID_STATE',
		'path': null,
		'message': 'state is more than 1,000 levels deep'
	}, 'throws for 1,001 levels' );

	state = {};
	state.self = state;
	t.throws( createView.bind( null, state, options ), /more than 1,000 levels/, 'throws if the state contains itself' );
	t.end();
});

tape( 'createView: the function throws an error if the IDs of a readable list are not valid', function test( t ) {
	var options;
	var state;

	options = {
		'read': [ '/cart/items/*/qty' ],
		'arrayKeys': {
			'/cart/items': 'id'
		}
	};
	state = createState();
	state.cart.items[ 1 ].id = 'milk';
	t.throws( createView.bind( null, state, options ), {
		'name': 'AgentPatchError',
		'code': 'INVALID_ID',
		'path': '/cart/items'
	}, 'duplicate ID' );

	delete state.cart.items[ 1 ].id;
	t.throws( createView.bind( null, state, options ), /position 1 has no valid ID/, 'missing ID' );

	options.read = [ '/user' ];
	t.ok( createView( state, options ), 'ignores a hidden list' );
	t.end();
});

tape( 'createView: the function throws an error if the options are not valid', function test( t ) {
	t.throws( createView.bind( null, {} ), /Options argument must be an object/, 'no options' );
	t.throws( createView.bind( null, {}, {
		'read': '/cart'
	}), /`read` must be an array/, 'invalid option' );
	t.end();
});
