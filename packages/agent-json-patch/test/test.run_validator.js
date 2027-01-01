'use strict';

// MODULES //

var tape = require( 'tape' );
var runValidator = require( './../lib/run_validator.js' );
var parseOptions = require( './../lib/parse_options.js' );


// FUNCTIONS //

/**
* Creates a state.
*
* @private
* @returns {Object} state
*/
function createState() {
	return {
		'items': [
			{
				'id': 'milk',
				'qty': 1,
				'cost': 2
			},
			{
				'id': 'eggs',
				'qty': 6,
				'cost': 3
			}
		],
		'inbox': {},
		'users': [
			{
				'id': 'secret'
			}
		]
	};
}

/**
* Creates options with a validator which always returns the same value.
*
* @private
* @param {*} result - value to return
* @returns {Object} options
*/
function createOptions( result ) {
	return parseOptions({
		'read': [ '/items/*/qty' ],
		'write': [ '/inbox' ],
		'arrayKeys': {
			'/items': 'id',
			'/users': 'id'
		},
		'validate': validate
	});

	/**
	* Returns the given result.
	*
	* @private
	* @returns {*} result
	*/
	function validate() {
		return result;
	}
}

/**
* Runs a validator which reports one problem, and returns the path of the error.
*
* @private
* @param {*} path - path of the problem
* @returns {(string|null)} path of the error
*/
function getPath( path ) {
	var problem = {
		'path': path,
		'message': 'is wrong'
	};
	return runValidator( createState(), createOptions( [ problem ] ) )[ 0 ].path;
}


// TESTS //

tape( 'runValidator: an empty array means that the state is valid', function test( t ) {
	t.deepEqual( runValidator( createState(), createOptions( [] ) ), [], 'returns no errors' );
	t.end();
});

tape( 'runValidator: the function returns one error for each problem', function test( t ) {
	var errors = runValidator( createState(), createOptions( [
		{
			'path': '/items/1/qty',
			'message': 'must be even',
			'extra': 5
		},
		{
			'path': '',
			'message': 'is too small'
		}
	] ) );
	t.strictEqual( errors.length, 2, 'returns two errors' );
	t.strictEqual( errors[ 0 ].name, 'AgentPatchError', 'has the expected type' );
	t.strictEqual( errors[ 0 ].code, 'VALIDATION_FAILED', 'has the expected code' );
	t.strictEqual( errors[ 0 ].path, '/items/eggs/qty', 'uses the ID in the path' );
	t.strictEqual( errors[ 0 ].message, 'must be even', 'keeps the message' );
	t.strictEqual( errors[ 1 ].path, '', 'keeps the path of the whole state' );
	t.end();
});

tape( 'runValidator: the path is `null` if the model may not know it', function test( t ) {
	t.strictEqual( getPath( '/items/0/qty' ), '/items/milk/qty', 'readable path' );
	t.strictEqual( getPath( '/items/0' ), '/items/milk', 'path above a readable path' );
	t.strictEqual( getPath( '/inbox/message' ), '/inbox/message', 'writable path' );
	t.strictEqual( getPath( '/items/0/cost' ), null, 'hidden field' );
	t.strictEqual( getPath( '/users/0/name' ), null, 'hidden ID' );
	t.strictEqual( getPath( '/users' ), null, 'hidden list' );
	t.end();
});

tape( 'runValidator: the validator gets a full copy with lists as arrays', function test( t ) {
	var options;
	var state;

	state = createState();
	state.shared = state.items[ 0 ];
	options = parseOptions({
		'validate': validate
	});
	runValidator( state, options );

	t.strictEqual( state.items[ 0 ].qty, 1, 'changes of the validator are not saved' );
	t.strictEqual( state.items.length, 2, 'lists do not change either' );
	t.end();

	function validate( next ) {
		t.deepEqual( next, state, 'has the same values' );
		next.items[ 0 ].qty = 100;
		t.strictEqual( next.shared.qty, 1, 'shared values are separate in the copy' );
		next.items.length = 0;
		return [];
	}
});

tape( 'runValidator: the function throws an error if the validator does not return an array', function test( t ) {
	var values;
	var i;

	values = [ void 0, null, true, false, 'is wrong', {}, Promise.resolve( [] ) ];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( runValidator.bind( null, createState(), createOptions( values[ i ] ) ), {
			'name': 'TypeError',
			'message': 'invalid result. `validate` must return an array of problems, and not a promise.'
		}, 'value ' + i );
	}
	t.end();
});

tape( 'runValidator: the function throws an error if a problem is not valid', function test( t ) {
	var values;
	var i;

	values = [
		'is wrong',
		null,
		void 0,
		{},
		{
			'path': '/items',
			'message': 5
		}
	];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( runValidator.bind( null, createState(), createOptions( [ values[ i ] ] ) ), {
			'name': 'TypeError',
			'message': 'invalid result. Each problem from `validate` must be an object with a `path` and a `message`.'
		}, 'problem ' + i );
	}
	values = [ void 0, null, 'items', [ 'items' ], '/~' ];

	for ( i = 0; i < values.length; i++ ) {
		t.throws( getPath.bind( null, values[ i ] ), {
			'name': 'TypeError',
			'message': 'invalid result. Each `path` from `validate` must be a JSON Pointer.'
		}, 'path ' + i );
	}
	t.end();
});

tape( 'runValidator: an error of the validator itself is not hidden', function test( t ) {
	var options = parseOptions({
		'validate': validate
	});
	t.throws( runValidator.bind( null, createState(), options ), RangeError, 'throws the original error' );
	t.end();

	function validate() {
		throw new RangeError( 'bug' );
	}
});
