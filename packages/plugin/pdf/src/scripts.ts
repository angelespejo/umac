export const PDF_SCRIPT = `
ObjC.import('Foundation');
ObjC.import('PDFKit');
ObjC.import('AppKit');
ObjC.import('CoreGraphics');
ObjC.import('CoreImage');
ObjC.import('ImageIO');
ObjC.import('Vision');

function isNil( value ) {
	if ( value === null || value === undefined ) return true;
	try {
		if ( typeof value.isNil === 'function' && value.isNil() ) return true;
	}
	catch ( error ) {}
	return false;
}
function bool( value ) {
	if ( isNil( value ) ) return false;
	if ( typeof value === 'boolean' ) return value;
	if ( typeof value === 'number' ) return value !== 0;
	if ( typeof value === 'string' ) return value === 'true' || value === '1' || value === 'yes' || value === 'on';
	try {
		return Boolean( ObjC.unwrap( value ) );
	}
	catch ( error ) {
		return Boolean( value );
	}
}
function stringValue( value ) {
	if ( isNil( value ) ) return null;
	try {
		var js = value.js;
		if ( typeof js === 'string' ) return js;
	}
	catch ( error ) {}
	try {
		var unwrapped = ObjC.unwrap( value );
		if ( typeof unwrapped === 'string' ) return unwrapped;
		if ( unwrapped === undefined || unwrapped === null ) return null;
	}
	catch ( error ) {}
	try {
		if ( typeof value === 'string' ) return value;
	}
	catch ( error ) {}
	return null;
}
function numberValue( value ) {
	if ( isNil( value ) ) return null;
	try {
		var raw = value;
		try {
			var js = value.js;
			if ( js !== undefined && js !== null ) raw = js;
		}
		catch ( error ) {}
		var parsed = Number( ObjC.unwrap( raw ) );
		return isNaN( parsed ) ? null : parsed;
	}
	catch ( error ) {
		try {
			var parsed2 = Number( value );
			return isNaN( parsed2 ) ? null : parsed2;
		}
		catch ( error2 ) {
			return null;
		}
	}
}
function round2( value ) {
	return Math.round( value * 100 ) / 100;
}
function dirname( path ) {
	var index = path.lastIndexOf( '/' );
	return index <= 0 ? '/' : path.slice( 0, index );
}
function basenameNoExt( path ) {
	var name = path.slice( path.lastIndexOf( '/' ) + 1 );
	var dot = name.lastIndexOf( '.' );
	return dot > 0 ? name.slice( 0, dot ) : name;
}
function extensionOf( path ) {
	var name = path.slice( path.lastIndexOf( '/' ) + 1 );
	var dot = name.lastIndexOf( '.' );
	return dot > 0 ? name.slice( dot + 1 ).toLowerCase() : '';
}
function ensureDir( dir ) {
	if ( !dir ) return;
	var fm = $.NSFileManager.defaultManager;
	if ( bool( fm.fileExistsAtPath( dir ) ) ) return;
	var error = Ref();
	if ( !fm.createDirectoryAtPathWithIntermediateDirectoriesAttributesError( dir, true, $({}), error ) )
		throw new Error( 'Could not create directory: ' + dir );
}
function ensureParent( path ) {
	ensureDir( dirname( path ) );
}
function isDirectory( path ) {
	var fm = $.NSFileManager.defaultManager;
	var isDir = Ref();
	var exists = fm.fileExistsAtPathIsDirectory( path, isDir );
	return bool( exists ) && bool( isDir[0] );
}
function uniqueToken() {
	return String( Date.now() ) + '-' + String( Math.floor( Math.random() * 1000000000 ) );
}
function tempPathFor( outputPath ) {
	return outputPath + '.tmp-' + uniqueToken() + '.pdf';
}
function removeIfExists( path ) {
	try {
		var fm = $.NSFileManager.defaultManager;
		if ( bool( fm.fileExistsAtPath( path ) ) ) {
			var error = Ref();
			fm.removeItemAtPathError( path, error );
		}
	}
	catch ( error ) {}
}
function atomicReplace( tempPath, outputPath ) {
	var fm = $.NSFileManager.defaultManager;
	if ( !bool( fm.fileExistsAtPath( outputPath ) ) ) {
		var moveError = Ref();
		if ( !fm.moveItemAtPathToPathError( tempPath, outputPath, moveError ) )
			throw new Error( 'Could not move output file into place: ' + outputPath );
		return;
	}
	var replaceError = Ref();
	var replaced = fm.replaceItemAtURLWithItemAtURLBackupItemNameOptionsResultingItemURLError(
		$.NSURL.fileURLWithPath( outputPath ),
		$.NSURL.fileURLWithPath( tempPath ),
		$(''),
		0,
		null,
		replaceError
	);
	if ( !bool( replaced ) )
		throw new Error( 'Could not replace output file: ' + outputPath );
}
function mediaBoxInfo( width, height ) {
	var rect = $.CGRectMake( 0, 0, width, height );
	var value = $.NSValue.valueWithRect( rect );
	var buffer = $.NSMutableData.dataWithLength( 32 );
	value.getValue( buffer.mutableBytes );
	var info = $.NSMutableDictionary.alloc.init;
	info.setObjectForKey( buffer, $('MediaBox') );
	return info;
}
function openDocument( path, password, allowLocked ) {
	var doc = $.PDFDocument.alloc.initWithURL( $.NSURL.fileURLWithPath( path ) );
	if ( isNil( doc ) ) throw new Error( 'Could not open PDF: ' + path );
	if ( bool( doc.isLocked ) ) {
		if ( password !== null && password !== undefined && String( password ).length > 0 )
			doc.unlockWithPassword( $( String( password ) ) );
		if ( bool( doc.isLocked ) && !allowLocked ) {
			if ( password ) throw new Error( 'Incorrect password or could not unlock PDF.' );
			throw new Error( 'PDF is password protected. Use --password to unlock it.' );
		}
	}
	return doc;
}
function writeDocument( doc, outputPath, options ) {
	ensureParent( outputPath );
	var tempPath = tempPathFor( outputPath );
	var nsOptions = options && typeof options.objectForKey === 'function' ? options : $( options || {} );
	try {
		var ok = bool( doc.writeToURLWithOptions( $.NSURL.fileURLWithPath( tempPath ), nsOptions ) );
		if ( !ok ) throw new Error( 'Could not write PDF: ' + outputPath );
		atomicReplace( tempPath, outputPath );
	}
	catch ( error ) {
		removeIfExists( tempPath );
		throw error;
	}
}
function parsePages( spec, count ) {
	if ( isNil( spec ) || spec === '' || spec === 'all' ) {
		var all = [];
		for ( var i = 0; i < count; i++ ) all.push( i );
		return all;
	}
	var tokens = String( spec ).split( ',' );
	var pages = [];
	function addPage( pageNumber ) {
		var index = pageNumber - 1;
		if ( pages.indexOf( index ) !== -1 ) throw new Error( 'Duplicate page: ' + pageNumber + '.' );
		pages.push( index );
	}
	for ( var t = 0; t < tokens.length; t++ ) {
		var token = tokens[t].trim();
		if ( !token ) continue;
		var single = token.match( /^(\\d+)$/ );
		if ( single ) {
			var n = Number( single[1] );
			if ( n < 1 || n > count ) throw new Error( 'Page ' + n + ' is out of range (1-' + count + ').' );
			addPage( n );
			continue;
		}
		var range = token.match( /^(\\d+)-(\\d+)$/ );
		if ( range ) {
			var a = Number( range[1] );
			var b = Number( range[2] );
			if ( a < 1 || b > count || a > b ) throw new Error( 'Invalid page range: ' + token + '. Valid range is 1-' + count + '.' );
			for ( var p = a; p <= b; p++ ) addPage( p );
			continue;
		}
		throw new Error( 'Invalid page range: ' + token + '. Use 1-based pages like 1-3,5.' );
	}
	if ( !pages.length ) throw new Error( 'Page selection cannot be empty.' );
	return pages;
}
function pageInfo( page, index ) {
	var bounds = page.boundsForBox( 0 );
	var rotation = numberValue( page.rotation );
	if ( rotation === null ) rotation = 0;
	return {
		index,
		width   : round2( Number( bounds.size.width ) ),
		height  : round2( Number( bounds.size.height ) ),
		rotation,
		label   : stringValue( page.label ),
	};
}
function dateValue( value ) {
	if ( isNil( value ) ) return null;
	try {
		var interval = numberValue( value.timeIntervalSince1970 );
		if ( interval !== null ) return new Date( interval * 1000 ).toISOString();
	}
	catch ( error ) {}
	return stringValue( value );
}
function attributesToJs( doc ) {
	var out = {
		title            : null,
		author           : null,
		subject          : null,
		keywords         : [],
		creator          : null,
		producer         : null,
		creationDate     : null,
		modificationDate : null,
	};
	var attrs = doc.documentAttributes;
	if ( isNil( attrs ) ) return out;
	function get( key ) {
		try {
			return attrs.objectForKey( key );
		}
		catch ( error ) {
			return null;
		}
	}
	out.title = stringValue( get( 'Title' ) );
	out.author = stringValue( get( 'Author' ) );
	out.subject = stringValue( get( 'Subject' ) );
	out.creator = stringValue( get( 'Creator' ) );
	out.producer = stringValue( get( 'Producer' ) );
	out.creationDate = dateValue( get( 'CreationDate' ) );
	out.modificationDate = dateValue( get( 'ModDate' ) );
	var keywords = get( 'Keywords' );
	if ( !isNil( keywords ) ) {
		if ( typeof keywords.objectAtIndex === 'function' ) {
			var list = [];
			for ( var i = 0; i < Number( keywords.count ); i++ ) {
				var item = stringValue( keywords.objectAtIndex( i ) );
				if ( item !== null ) list.push( item );
			}
			out.keywords = list;
		}
		else {
			var text = stringValue( keywords );
			if ( text ) out.keywords = text.split( /,\\s*/ );
		}
	}
	return out;
}
function copyDocumentAttributes( sourceDoc, targetDoc ) {
	try {
		var attrs = sourceDoc.documentAttributes;
		if ( !isNil( attrs ) ) targetDoc.setDocumentAttributes( attrs );
	}
	catch ( error ) {}
}
function copyOutline( sourceDoc, targetDoc ) {
	try {
		var sourceRoot = sourceDoc.outlineRoot;
		if ( isNil( sourceRoot ) || Number( sourceRoot.numberOfChildren ) === 0 ) return;
		var targetRoot = $.PDFOutline.alloc.init;
		function cloneChildren( sourceParent, targetParent ) {
			var count = Number( sourceParent.numberOfChildren );
			for ( var i = 0; i < count; i++ ) {
				var sourceChild = sourceParent.childAtIndex( i );
				if ( isNil( sourceChild ) ) continue;
				var targetChild = $.PDFOutline.alloc.init;
				var label = stringValue( sourceChild.label );
				if ( label !== null ) targetChild.setLabel( $( label ) );
				var destination = sourceChild.destination;
				if ( !isNil( destination ) ) {
					var sourcePage = destination.page;
					if ( !isNil( sourcePage ) ) {
						var pageIndex = Number( sourceDoc.indexForPage( sourcePage ) );
						if ( !isNaN( pageIndex ) && pageIndex >= 0 && pageIndex < Number( targetDoc.pageCount ) ) {
							var targetDestination = $.PDFDestination.alloc.initWithPageAtPoint( targetDoc.pageAtIndex( pageIndex ), destination.point );
							try {
								var zoom = numberValue( destination.zoom );
								if ( zoom !== null ) targetDestination.setZoom( zoom );
							}
							catch ( error ) {}
							targetChild.setDestination( targetDestination );
						}
					}
				}
				try {
					targetChild.setIsOpen( bool( sourceChild.isOpen ) );
				}
				catch ( error ) {}
				targetParent.insertChildAtIndex( targetChild, Number( targetParent.numberOfChildren ) );
				cloneChildren( sourceChild, targetChild );
			}
		}
		cloneChildren( sourceRoot, targetRoot );
		if ( Number( targetRoot.numberOfChildren ) > 0 ) targetDoc.setOutlineRoot( targetRoot );
	}
	catch ( error ) {}
}
function hexToRgb( hex ) {
	var value = String( hex || '#000000' ).replace( '#', '' );
	if ( value.length === 3 ) value = value[0] + value[0] + value[1] + value[1] + value[2] + value[2];
	if ( !/^[0-9a-fA-F]{6}$/.test( value ) ) throw new Error( 'Invalid color: ' + hex );
	return {
		r : parseInt( value.slice( 0, 2 ), 16 ) / 255,
		g : parseInt( value.slice( 2, 4 ), 16 ) / 255,
		b : parseInt( value.slice( 4, 6 ), 16 ) / 255,
	};
}
function colorFromHex( hex, alpha ) {
	var rgb = hexToRgb( hex );
	var a = typeof alpha === 'number' ? alpha : 1;
	return $.NSColor.colorWithCalibratedRedGreenBlueAlpha( rgb.r, rgb.g, rgb.b, a );
}
function rasterizeImage( image ) {
	var tiff = image.TIFFRepresentation;
	if ( isNil( tiff ) ) throw new Error( 'Could not rasterize image.' );
	var rep = $.NSBitmapImageRep.imageRepWithData( tiff );
	if ( isNil( rep ) ) throw new Error( 'Could not rasterize image.' );
	return rep;
}
function compositeBitmap( rep, background ) {
	var width = Number( rep.pixelsWide );
	var height = Number( rep.pixelsHigh );
	var cg = rep.CGImage;
	if ( isNil( cg ) ) throw new Error( 'Could not read rendered image.' );
	var colorSpace = $.CGColorSpaceCreateDeviceRGB();
	var ctx = $.CGBitmapContextCreate( null, width, height, 8, 0, colorSpace, 1 );
	if ( isNil( ctx ) ) throw new Error( 'Could not create image canvas.' );
	var rgb = hexToRgb( background || '#ffffff' );
	$.CGContextSetRGBFillColor( ctx, rgb.r, rgb.g, rgb.b, 1 );
	$.CGContextFillRect( ctx, $.CGRectMake( 0, 0, width, height ) );
	$.CGContextDrawImage( ctx, $.CGRectMake( 0, 0, width, height ), cg );
	var outputCg = $.CGBitmapContextCreateImage( ctx );
	if ( isNil( outputCg ) ) throw new Error( 'Could not create composited image.' );
	return $.NSBitmapImageRep.alloc.initWithCGImage( outputCg );
}
function encodeImage( image, format, quality, background ) {
	var rep = rasterizeImage( image );
	if ( background || format === 'jpeg' ) rep = compositeBitmap( rep, background || '#ffffff' );
	var type = format === 'jpeg' ? $.NSBitmapImageFileTypeJPEG : $.NSBitmapImageFileTypePNG;
	var props = {};
	if ( format === 'jpeg' ) props['NSImageCompressionFactor'] = Math.max( 0.01, Math.min( 1, quality ) );
	var data = rep.representationUsingTypeProperties( type, $( props ) );
	if ( isNil( data ) ) throw new Error( 'Could not encode output image.' );
	return {
		data,
		width  : Number( rep.pixelsWide ),
		height : Number( rep.pixelsHigh ),
	};
}
function ocrImage( image, languages ) {
	var tiff = image.TIFFRepresentation;
	if ( isNil( tiff ) ) throw new Error( 'Could not render page for OCR.' );
	var ciImage = $.CIImage.imageWithData( tiff );
	if ( isNil( ciImage ) ) throw new Error( 'Could not prepare page for OCR.' );
	var handler = $.VNImageRequestHandler.alloc.initWithCIImageOptions( ciImage, $({}) );
	var request = $.VNRecognizeTextRequest.alloc.init;
	request.setRecognitionLevel( 0 );
	request.setUsesLanguageCorrection( true );
	if ( languages && languages.length ) request.setRecognitionLanguages( $( languages ) );
	var error = Ref();
	if ( !handler.performRequestsError( $( [ request ] ), error ) )
		throw new Error( 'Vision OCR failed: ' + ( error[0] ? String( error[0] ) : 'unknown error' ) );
	var lines = [];
	var results = request.results;
	if ( !isNil( results ) ) {
		for ( var i = 0; i < Number( results.count ); i++ ) {
			var observation = results.objectAtIndex( i );
			var candidates = observation.topCandidates( 1 );
			if ( isNil( candidates ) || Number( candidates.count ) === 0 ) continue;
			var candidate = candidates.firstObject;
			if ( isNil( candidate ) ) continue;
			var text = stringValue( candidate.string );
			if ( text ) lines.push( text );
		}
	}
	return lines.join( '\\n' );
}
function actionInfo( input, options ) {
	var doc = openDocument( input, options.password, true );
	var encrypted = bool( doc.isEncrypted );
	var locked = bool( doc.isLocked );
	var result = {
		pageCount    : Number( doc.pageCount ),
		encrypted,
		locked,
		majorVersion : numberValue( doc.majorVersion ),
		minorVersion : numberValue( doc.minorVersion ),
		permissions  : null,
		metadata     : attributesToJs( doc ),
		pages        : [],
	};
	if ( !locked ) {
		result.permissions = {
			printing             : bool( doc.allowsPrinting ),
			copying              : bool( doc.allowsCopying ),
			documentChanges      : bool( doc.allowsDocumentChanges ),
			documentAssembly     : bool( doc.allowsDocumentAssembly ),
			contentAccessibility : bool( doc.allowsContentAccessibility ),
			commenting           : bool( doc.allowsCommenting ),
			formFieldEntry       : bool( doc.allowsFormFieldEntry ),
		};
		for ( var i = 0; i < Number( doc.pageCount ); i++ ) result.pages.push( pageInfo( doc.pageAtIndex( i ), i ) );
	}
	return JSON.stringify( result );
}
function actionText( input, options ) {
	var doc = openDocument( input, options.password, false );
	var count = Number( doc.pageCount );
	var pages = parsePages( options.pages, count );
	var resultPages = [];
	for ( var p = 0; p < pages.length; p++ ) {
		var index = pages[p];
		var page = doc.pageAtIndex( index );
		var text = stringValue( page.string ) || '';
		var usedOcr = false;
		var shouldOcr = bool( options.ocrAll ) || ( bool( options.ocr ) && text.replace( /\\s/g, '' ).length === 0 );
		if ( shouldOcr ) {
			var bounds = page.boundsForBox( 0 );
			var rotation = numberValue( page.rotation );
			if ( rotation === null ) rotation = 0;
			var widthPt = Number( bounds.size.width );
			var heightPt = Number( bounds.size.height );
			if ( rotation % 180 !== 0 ) {
				var swap = widthPt;
				widthPt = heightPt;
				heightPt = swap;
			}
			var scale = typeof options.ocrScale === 'number' ? options.ocrScale : 2;
			var width = Math.max( 1, Math.round( widthPt * scale ) );
			var height = Math.max( 1, Math.round( heightPt * scale ) );
			var image = page.thumbnailOfSizeForBox( $.NSMakeSize( width, height ), 0 );
			if ( isNil( image ) ) throw new Error( 'Could not render page ' + ( index + 1 ) + ' for OCR.' );
			var ocrText = ocrImage( image, options.lang );
			if ( ocrText ) {
				text = text ? text + '\\n' + ocrText : ocrText;
				usedOcr = true;
			}
		}
		resultPages.push( {
			page : index + 1,
			text,
			ocr  : usedOcr,
		} );
	}
	return JSON.stringify( {
		pageCount : count,
		pages     : resultPages,
		text      : resultPages.map( function ( item ) { return item.text; } ).join( '\\n\\n' ),
	} );
}
function actionSearch( input, options ) {
	var doc = openDocument( input, options.password, false );
	var query = String( options.query || '' );
	if ( !query ) throw new Error( 'Search query cannot be empty.' );
	var compareOptions = bool( options.caseSensitive ) ? 0 : 1;
	var selections = doc.findStringWithOptions( $( query ), compareOptions );
	var allowed = null;
	if ( !isNil( options.pages ) && options.pages !== '' && options.pages !== 'all' ) {
		allowed = {};
		var indices = parsePages( options.pages, Number( doc.pageCount ) );
		for ( var i = 0; i < indices.length; i++ ) allowed[indices[i]] = true;
	}
	var matches = [];
	if ( !isNil( selections ) ) {
		for ( var s = 0; s < Number( selections.count ); s++ ) {
			var selection = selections.objectAtIndex( s );
			var selectionPages = selection.pages;
			if ( isNil( selectionPages ) || Number( selectionPages.count ) === 0 ) continue;
			var firstPage = selectionPages.objectAtIndex( 0 );
			var pageIndex = Number( doc.indexForPage( firstPage ) );
			if ( isNaN( pageIndex ) ) continue;
			if ( allowed && !allowed[pageIndex] ) continue;
			var rect = selection.boundsForPage( firstPage );
			matches.push( {
				page : pageIndex + 1,
				text : stringValue( selection.string ) || '',
				bounds : {
					x      : round2( Number( rect.origin.x ) ),
					y      : round2( Number( rect.origin.y ) ),
					width  : round2( Number( rect.size.width ) ),
					height : round2( Number( rect.size.height ) ),
				},
			} );
		}
	}
	return JSON.stringify( {
		query,
		count : matches.length,
		matches,
	} );
}
function outlineWalk( doc, outline ) {
	var list = [];
	if ( isNil( outline ) ) return list;
	var count = Number( outline.numberOfChildren );
	for ( var i = 0; i < count; i++ ) {
		var child = outline.childAtIndex( i );
		if ( isNil( child ) ) continue;
		var item = {
			title    : stringValue( child.label ) || '',
			page     : null,
			children : outlineWalk( doc, child ),
		};
		var destination = child.destination;
		if ( !isNil( destination ) ) {
			var page = destination.page;
			if ( !isNil( page ) ) {
				var index = Number( doc.indexForPage( page ) );
				if ( !isNaN( index ) ) item.page = index + 1;
			}
		}
		list.push( item );
	}
	return list;
}
function actionOutline( input, options ) {
	var doc = openDocument( input, options.password, false );
	return JSON.stringify( { items: outlineWalk( doc, doc.outlineRoot ) } );
}
function actionMetadata( input, options ) {
	var doc = openDocument( input, options.password, false );
	var keys = [ 'title', 'author', 'subject', 'keywords', 'creator', 'producer' ];
	var changed = false;
	for ( var i = 0; i < keys.length; i++ ) {
		if ( options[keys[i]] !== undefined ) changed = true;
	}
	if ( !changed ) return JSON.stringify( { metadata: attributesToJs( doc ) } );
	var attrs = doc.documentAttributes;
	var mutable = isNil( attrs ) ? $.NSMutableDictionary.alloc.init : attrs.mutableCopy;
	function setAttr( key, value ) {
		if ( value === null || value === undefined ) mutable.removeObjectForKey( key );
		else mutable.setObjectForKey( $( String( value ) ), key );
	}
	if ( options.title !== undefined ) setAttr( 'Title', options.title );
	if ( options.author !== undefined ) setAttr( 'Author', options.author );
	if ( options.subject !== undefined ) setAttr( 'Subject', options.subject );
	if ( options.creator !== undefined ) setAttr( 'Creator', options.creator );
	if ( options.producer !== undefined ) setAttr( 'Producer', options.producer );
	if ( options.keywords !== undefined ) {
		if ( options.keywords === null ) mutable.removeObjectForKey( 'Keywords' );
		else {
			var keywordList = $.NSMutableArray.alloc.init;
			var values = options.keywords instanceof Array ? options.keywords : [ options.keywords ];
			for ( var k = 0; k < values.length; k++ ) keywordList.addObject( $( String( values[k] ) ) );
			mutable.setObjectForKey( keywordList, 'Keywords' );
		}
	}
	doc.setDocumentAttributes( mutable );
	writeDocument( doc, options.output, {} );
	return JSON.stringify( {
		output   : options.output,
		metadata : attributesToJs( doc ),
	} );
}
function actionMerge( input, options ) {
	var outputDoc = $.PDFDocument.alloc.init;
	var inputs = options.inputs || [];
	var docs = [];
	for ( var i = 0; i < inputs.length; i++ ) {
		var doc = openDocument( inputs[i], options.password, false );
		docs.push( doc );
		for ( var p = 0; p < Number( doc.pageCount ); p++ ) {
			outputDoc.insertPageAtIndex( doc.pageAtIndex( p ).copy, Number( outputDoc.pageCount ) );
		}
	}
	if ( docs.length ) {
		copyDocumentAttributes( docs[0], outputDoc );
		copyOutline( docs[0], outputDoc );
	}
	writeDocument( outputDoc, options.output, {} );
	return JSON.stringify( {
		output : options.output,
		pages  : Number( outputDoc.pageCount ),
		inputs,
	} );
}
function actionSplit( input, options ) {
	var doc = openDocument( input, options.password, false );
	var count = Number( doc.pageCount );
	var hasPages = !isNil( options.pages ) && options.pages !== '' && options.pages !== 'all';
	var selected = parsePages( options.pages, count );
	var each = bool( options.each ) || ( !hasPages && !options.chunk );
	var chunk = options.chunk ? Number( options.chunk ) : ( each ? 1 : selected.length );
	if ( !Number.isInteger( chunk ) || chunk < 1 ) throw new Error( 'Chunk size must be a positive integer.' );
	var files = [];
	if ( hasPages && !bool( options.each ) && !options.chunk ) {
		var singleDoc = $.PDFDocument.alloc.init;
		for ( var i = 0; i < selected.length; i++ )
			singleDoc.insertPageAtIndex( doc.pageAtIndex( selected[i] ).copy, Number( singleDoc.pageCount ) );
		copyDocumentAttributes( doc, singleDoc );
		writeDocument( singleDoc, options.output, {} );
		return JSON.stringify( {
			pageCount : count,
			files     : [ {
				output : options.output,
				pages  : selected.map( function ( index ) { return index + 1; } ),
			} ],
		} );
	}
	var outputDir = options.output;
	ensureDir( outputDir );
	var base = basenameNoExt( input );
	for ( var start = 0; start < selected.length; start += chunk ) {
		var group = selected.slice( start, start + chunk );
		var partDoc = $.PDFDocument.alloc.init;
		for ( var g = 0; g < group.length; g++ )
			partDoc.insertPageAtIndex( doc.pageAtIndex( group[g] ).copy, Number( partDoc.pageCount ) );
		copyDocumentAttributes( doc, partDoc );
		var pageLabels = group.map( function ( index ) { return index + 1; } );
		var first = pageLabels[0];
		var last = pageLabels[pageLabels.length - 1];
		var suffix = pageLabels.length === 1
			? String( first )
			: ( last - first === pageLabels.length - 1 ? first + '-' + last : pageLabels.join( '_' ) );
		var outputPath = outputDir + '/' + base + '-page-' + suffix + '.pdf';
		writeDocument( partDoc, outputPath, {} );
		files.push( {
			output : outputPath,
			pages  : pageLabels,
		} );
	}
	return JSON.stringify( {
		pageCount : count,
		files,
	} );
}
function actionRotate( input, options ) {
	var doc = openDocument( input, options.password, false );
	var count = Number( doc.pageCount );
	var pages = parsePages( options.pages, count );
	var degrees = Number( options.degrees );
	if ( !isFinite( degrees ) || degrees % 90 !== 0 ) throw new Error( 'Rotation must be a multiple of 90 degrees.' );
	for ( var i = 0; i < pages.length; i++ ) {
		var page = doc.pageAtIndex( pages[i] );
		var current = numberValue( page.rotation );
		if ( current === null ) current = 0;
		var next = ( ( current + degrees ) % 360 + 360 ) % 360;
		page.setRotation( next );
	}
	writeDocument( doc, options.output, {} );
	return JSON.stringify( {
		output  : options.output,
		pages   : pages.map( function ( index ) { return index + 1; } ),
		degrees,
	} );
}
function actionExtract( input, options ) {
	var doc = openDocument( input, options.password, false );
	var count = Number( doc.pageCount );
	var selected = parsePages( options.pages, count );
	var format = String( options.format || 'png' ).toLowerCase();
	if ( format !== 'png' && format !== 'jpeg' && format !== 'jpg' ) throw new Error( 'Invalid image format: ' + format + '. Use png or jpeg.' );
	if ( format === 'jpg' ) format = 'jpeg';
	var ext = format === 'jpeg' ? 'jpg' : 'png';
	var dpi = typeof options.dpi === 'number' ? options.dpi : 150;
	var scale = dpi / 72;
	var quality = typeof options.quality === 'number' ? options.quality / 100 : 0.9;
	var background = options.background || null;
	if ( format === 'jpeg' && !background ) background = '#ffffff';
	var output = options.output || null;
	var singleFile = null;
	var outputDir = null;
	if ( output ) {
		var outExt = extensionOf( output );
		var dir = isDirectory( output );
		var imageExt = outExt === 'png' || outExt === 'jpg' || outExt === 'jpeg';
		if ( dir ) outputDir = output;
		else if ( selected.length === 1 && ( outExt === '' || imageExt ) ) {
			singleFile = outExt === '' ? output + '.' + ext : output;
			ensureParent( singleFile );
		}
		else if ( selected.length > 1 && outExt === '' ) {
			outputDir = output;
			ensureDir( outputDir );
		}
		else if ( selected.length > 1 && imageExt ) throw new Error( 'Output must be a directory when extracting multiple pages.' );
		else if ( selected.length === 1 ) throw new Error( 'Output must be an image file (.png/.jpg) or a directory.' );
		else throw new Error( 'Output must be a directory when extracting multiple pages.' );
	}
	else {
		outputDir = dirname( input );
	}
	var base = basenameNoExt( input );
	var files = [];
	for ( var i = 0; i < selected.length; i++ ) {
		var index = selected[i];
		var page = doc.pageAtIndex( index );
		var bounds = page.boundsForBox( 0 );
		var rotation = numberValue( page.rotation );
		if ( rotation === null ) rotation = 0;
		var widthPt = Number( bounds.size.width );
		var heightPt = Number( bounds.size.height );
		if ( rotation % 180 !== 0 ) {
			var swap = widthPt;
			widthPt = heightPt;
			heightPt = swap;
		}
		var width = Math.max( 1, Math.round( widthPt * scale ) );
		var height = Math.max( 1, Math.round( heightPt * scale ) );
		var image = page.thumbnailOfSizeForBox( $.NSMakeSize( width, height ), 0 );
		if ( isNil( image ) ) throw new Error( 'Could not render page ' + ( index + 1 ) + '.' );
		var encoded = encodeImage( image, format, quality, background );
		var outputPath = singleFile ? singleFile : outputDir + '/' + base + '-page-' + ( index + 1 ) + '.' + ext;
		if ( !bool( encoded.data.writeToURLAtomically( $.NSURL.fileURLWithPath( outputPath ), true ) ) )
			throw new Error( 'Could not write image: ' + outputPath );
		files.push( {
			page   : index + 1,
			output : outputPath,
			width  : encoded.width,
			height : encoded.height,
		} );
	}
	return JSON.stringify( {
		format,
		files,
	} );
}
function loadImageInfo( path ) {
	var source = $.CGImageSourceCreateWithURL( $.NSURL.fileURLWithPath( path ), null );
	if ( isNil( source ) ) throw new Error( 'Could not load image: ' + path );
	var cgImage = $.CGImageSourceCreateImageAtIndex( source, 0, null );
	if ( isNil( cgImage ) ) throw new Error( 'Could not decode image: ' + path );
	var pixelWidth = Number( $.CGImageGetWidth( cgImage ) );
	var pixelHeight = Number( $.CGImageGetHeight( cgImage ) );
	if ( !pixelWidth || !pixelHeight ) throw new Error( 'Invalid image size: ' + path );
	var dpiWidth = 72;
	var dpiHeight = 72;
	try {
		var propsRef = $.CGImageSourceCopyPropertiesAtIndex( source, 0, null );
		if ( !isNil( propsRef ) ) {
			var props = ObjC.castRefToObject( propsRef );
			if ( props ) {
				var w = numberValue( props.objectForKey( 'DPIWidth' ) );
				var h = numberValue( props.objectForKey( 'DPIHeight' ) );
				if ( w !== null && w > 0 ) dpiWidth = w;
				if ( h !== null && h > 0 ) dpiHeight = h;
			}
		}
	}
	catch ( error ) {}
	return {
		cgImage,
		width  : pixelWidth * 72 / dpiWidth,
		height : pixelHeight * 72 / dpiHeight,
	};
}
function actionFromImages( input, options ) {
	var images = options.images || [];
	if ( !images.length ) throw new Error( 'Specify at least one image.' );
	var pageSize = String( options.pageSize || 'fit' ).toLowerCase();
	var margin = typeof options.margin === 'number' ? options.margin : 0;
	var background = options.background || '#ffffff';
	var tempPath = tempPathFor( options.output );
	ensureParent( options.output );
	try {
		var ctx = $.CGPDFContextCreateWithURL( $.NSURL.fileURLWithPath( tempPath ), null, null );
		if ( isNil( ctx ) ) throw new Error( 'Could not create output PDF: ' + options.output );
		var rgb = hexToRgb( background );
		for ( var i = 0; i < images.length; i++ ) {
			var info = loadImageInfo( images[i] );
			var pageWidth;
			var pageHeight;
			var drawRect;
			if ( pageSize === 'fit' ) {
				pageWidth = info.width + margin * 2;
				pageHeight = info.height + margin * 2;
				drawRect = $.NSMakeRect( margin, margin, info.width, info.height );
			}
			else if ( pageSize === 'a4' || pageSize === 'letter' ) {
				pageWidth = pageSize === 'a4' ? 595.28 : 612;
				pageHeight = pageSize === 'a4' ? 841.89 : 792;
				var contentWidth = Math.max( 1, pageWidth - margin * 2 );
				var contentHeight = Math.max( 1, pageHeight - margin * 2 );
				var fitScale = Math.min( contentWidth / info.width, contentHeight / info.height );
				var drawWidth = info.width * fitScale;
				var drawHeight = info.height * fitScale;
				drawRect = $.NSMakeRect( margin + ( contentWidth - drawWidth ) / 2, margin + ( contentHeight - drawHeight ) / 2, drawWidth, drawHeight );
			}
			else {
				throw new Error( 'Invalid page size: ' + pageSize + '. Use fit, a4 or letter.' );
			}
			$.CGPDFContextBeginPage( ctx, mediaBoxInfo( pageWidth, pageHeight ) );
			$.CGContextSetRGBFillColor( ctx, rgb.r, rgb.g, rgb.b, 1 );
			$.CGContextFillRect( ctx, $.CGRectMake( 0, 0, pageWidth, pageHeight ) );
			$.CGContextDrawImage( ctx, drawRect, info.cgImage );
			$.CGPDFContextEndPage( ctx );
		}
		$.CGPDFContextClose( ctx );
		atomicReplace( tempPath, options.output );
	}
	catch ( error ) {
		removeIfExists( tempPath );
		throw error;
	}
	return JSON.stringify( {
		output    : options.output,
		pageCount : images.length,
		images    : images.length,
	} );
}
function actionOptimize( input, options ) {
	var doc = openDocument( input, options.password, false );
	var writeOptions = $.NSMutableDictionary.alloc.init;
	if ( options.screen !== false )
		writeOptions.setObjectForKey( $.NSNumber.numberWithBool( true ), $('PDFDocumentOptimizeImagesForScreenOption') );
	if ( options.jpeg !== false )
		writeOptions.setObjectForKey( $.NSNumber.numberWithBool( true ), $('PDFDocumentSaveImagesAsJPEGOption') );
	if ( bool( options.burnAnnotations ) )
		writeOptions.setObjectForKey( $.NSNumber.numberWithBool( true ), $('PDFDocumentBurnInAnnotationsOption') );
	writeDocument( doc, options.output, writeOptions );
	return JSON.stringify( {
		output : options.output,
		options : {
			screen          : options.screen !== false,
			jpeg            : options.jpeg !== false,
			burnAnnotations : bool( options.burnAnnotations ),
		},
	} );
}
function actionEncrypt( input, options ) {
	var doc = openDocument( input, options.password, false );
	var userPassword = options.userPassword ? String( options.userPassword ) : null;
	var ownerPassword = options.ownerPassword ? String( options.ownerPassword ) : null;
	if ( !userPassword && !ownerPassword ) throw new Error( 'Specify --user-password and/or --owner-password.' );
	if ( !ownerPassword ) ownerPassword = userPassword;
	var writeOptions = $.NSMutableDictionary.alloc.init;
	if ( userPassword ) writeOptions.setObjectForKey( $( userPassword ), $('PDFDocumentUserPasswordOption') );
	writeOptions.setObjectForKey( $( ownerPassword ), $('PDFDocumentOwnerPasswordOption') );
	if ( typeof options.permissions === 'number' )
		writeOptions.setObjectForKey( $.NSNumber.numberWithUnsignedInteger( options.permissions ), $('PDFDocumentAccessPermissionsOption') );
	writeDocument( doc, options.output, writeOptions );
	return JSON.stringify( {
		output : options.output,
	} );
}
function actionDecrypt( input, options ) {
	var doc = openDocument( input, options.password, false );
	if ( !bool( doc.isEncrypted ) ) throw new Error( 'PDF is not encrypted.' );
	var outputDoc = $.PDFDocument.alloc.init;
	for ( var i = 0; i < Number( doc.pageCount ); i++ )
		outputDoc.insertPageAtIndex( doc.pageAtIndex( i ).copy, Number( outputDoc.pageCount ) );
	copyDocumentAttributes( doc, outputDoc );
	copyOutline( doc, outputDoc );
	writeDocument( outputDoc, options.output, {} );
	return JSON.stringify( {
		output : options.output,
	} );
}
function drawTextWatermark( ctx, text, pageWidth, pageHeight, options ) {
	var fontSize = typeof options.fontSize === 'number' ? options.fontSize : 48;
	var opacity = typeof options.opacity === 'number' ? options.opacity : 0.2;
	var color = colorFromHex( options.color || '#000000', opacity );
	var font = $.NSFont.boldSystemFontOfSize( fontSize );
	var attrs = $.NSMutableDictionary.alloc.init;
	attrs.setObjectForKey( font, $('NSFont') );
	attrs.setObjectForKey( color, $('NSColor') );
	var str = $( text );
	var size = str.sizeWithAttributes( attrs );
	var textWidth = Number( size.width );
	var textHeight = Number( size.height );
	var rotation = typeof options.rotation === 'number' ? options.rotation : 0;
	var position = String( options.position || 'center' );
	var tile = bool( options.tile ) || position === 'tile';
	var margin = 36;
	function drawAt( cx, cy ) {
		$.CGContextSaveGState( ctx );
		$.CGContextTranslateCTM( ctx, cx, cy );
		if ( rotation ) $.CGContextRotateCTM( ctx, -rotation * Math.PI / 180 );
		str.drawAtPointWithAttributes( $.NSMakePoint( -textWidth / 2, -textHeight / 2 ), attrs );
		$.CGContextRestoreGState( ctx );
	}
	if ( tile ) {
		var stepX = Math.max( textWidth + 80, 160 );
		var stepY = Math.max( textHeight + 120, 160 );
		var row = 0;
		for ( var y = margin + textHeight / 2; y < pageHeight + stepY; y += stepY ) {
			var offset = row % 2 === 0 ? 0 : stepX / 2;
			for ( var x = margin + textWidth / 2 + offset; x < pageWidth + stepX; x += stepX ) drawAt( x, y );
			row++;
		}
		return;
	}
	var cx = pageWidth / 2;
	var cy = pageHeight / 2;
	if ( position === 'top-left' ) {
		cx = margin + textWidth / 2;
		cy = pageHeight - margin - textHeight / 2;
	}
	else if ( position === 'top-right' ) {
		cx = pageWidth - margin - textWidth / 2;
		cy = pageHeight - margin - textHeight / 2;
	}
	else if ( position === 'bottom-left' ) {
		cx = margin + textWidth / 2;
		cy = margin + textHeight / 2;
	}
	else if ( position === 'bottom-right' ) {
		cx = pageWidth - margin - textWidth / 2;
		cy = margin + textHeight / 2;
	}
	drawAt( cx, cy );
}
function drawImageWatermark( ctx, watermark, pageWidth, pageHeight, options ) {
	var opacity = typeof options.opacity === 'number' ? options.opacity : 0.3;
	var size = watermark.size;
	var imageWidth = Number( size.width );
	var imageHeight = Number( size.height );
	if ( !imageWidth || !imageHeight ) throw new Error( 'Invalid watermark image.' );
	var maxWidth = pageWidth * 0.5;
	var maxHeight = pageHeight * 0.5;
	var scale = Math.min( maxWidth / imageWidth, maxHeight / imageHeight );
	var targetWidth = imageWidth * scale;
	var targetHeight = imageHeight * scale;
	var rotation = typeof options.rotation === 'number' ? options.rotation : 0;
	var position = String( options.position || 'center' );
	var tile = bool( options.tile ) || position === 'tile';
	var margin = 36;
	function drawAt( cx, cy ) {
		$.CGContextSaveGState( ctx );
		$.CGContextTranslateCTM( ctx, cx, cy );
		if ( rotation ) $.CGContextRotateCTM( ctx, -rotation * Math.PI / 180 );
		watermark.drawInRectFromRectOperationFraction(
			$.NSMakeRect( -targetWidth / 2, -targetHeight / 2, targetWidth, targetHeight ),
			$.NSZeroRect,
			$.NSCompositingOperationSourceOver,
			opacity
		);
		$.CGContextRestoreGState( ctx );
	}
	if ( tile ) {
		var stepX = targetWidth * 1.6;
		var stepY = targetHeight * 1.6;
		var row = 0;
		for ( var y = margin + targetHeight / 2; y < pageHeight + stepY; y += stepY ) {
			var offset = row % 2 === 0 ? 0 : stepX / 2;
			for ( var x = margin + targetWidth / 2 + offset; x < pageWidth + stepX; x += stepX ) drawAt( x, y );
			row++;
		}
		return;
	}
	var cx = pageWidth / 2;
	var cy = pageHeight / 2;
	if ( position === 'top-left' ) {
		cx = margin + targetWidth / 2;
		cy = pageHeight - margin - targetHeight / 2;
	}
	else if ( position === 'top-right' ) {
		cx = pageWidth - margin - targetWidth / 2;
		cy = pageHeight - margin - targetHeight / 2;
	}
	else if ( position === 'bottom-left' ) {
		cx = margin + targetWidth / 2;
		cy = margin + targetHeight / 2;
	}
	else if ( position === 'bottom-right' ) {
		cx = pageWidth - margin - targetWidth / 2;
		cy = margin + targetHeight / 2;
	}
	drawAt( cx, cy );
}
function actionWatermark( input, options ) {
	var doc = openDocument( input, options.password, false );
	var count = Number( doc.pageCount );
	var pages = parsePages( options.pages, count );
	var hasImage = options.image !== undefined && options.image !== null && String( options.image ).length > 0;
	var text = options.text !== undefined && options.text !== null ? String( options.text ) : '';
	if ( !hasImage && !text ) throw new Error( 'Specify a watermark text or --image.' );
	if ( hasImage && text ) throw new Error( 'Specify either text or image for the watermark, not both.' );
	var watermarkImage = null;
	if ( hasImage ) {
		watermarkImage = $.NSImage.alloc.initWithContentsOfFile( String( options.image ) );
		if ( isNil( watermarkImage ) ) throw new Error( 'Could not load watermark image: ' + options.image );
	}
	var selected = {};
	for ( var i = 0; i < pages.length; i++ ) selected[pages[i]] = true;
	var newDoc = $.PDFDocument.alloc.init;
	var tempFiles = [];
	var tempDocs = [];
	var tempDir = stringValue( $.NSTemporaryDirectory() ) || '/tmp';
	try {
		for ( var p = 0; p < count; p++ ) {
			if ( !selected[p] ) {
				newDoc.insertPageAtIndex( doc.pageAtIndex( p ).copy, Number( newDoc.pageCount ) );
				continue;
			}
			var page = doc.pageAtIndex( p );
			var bounds = page.boundsForBox( 0 );
			var rotation = numberValue( page.rotation );
			if ( rotation === null ) rotation = 0;
			var pageWidth = Number( bounds.size.width );
			var pageHeight = Number( bounds.size.height );
			if ( rotation % 180 !== 0 ) {
				var swap = pageWidth;
				pageWidth = pageHeight;
				pageHeight = swap;
			}
			var tempPath = tempDir + ( tempDir.charAt( tempDir.length - 1 ) === '/' ? '' : '/' ) + 'umac-pdf-wm-' + uniqueToken() + '-' + p + '.pdf';
			var ctx = $.CGPDFContextCreateWithURL( $.NSURL.fileURLWithPath( tempPath ), null, null );
			if ( isNil( ctx ) ) throw new Error( 'Could not create watermarked page for page ' + ( p + 1 ) + '.' );
			$.CGPDFContextBeginPage( ctx, mediaBoxInfo( pageWidth, pageHeight ) );
			$.CGContextSaveGState( ctx );
			page.drawWithBoxToContext( 0, ctx );
			$.CGContextRestoreGState( ctx );
			var nsctx = $.NSGraphicsContext.graphicsContextWithCGContextFlipped( ctx, false );
			$.NSGraphicsContext.setCurrentContext( nsctx );
			if ( watermarkImage ) drawImageWatermark( ctx, watermarkImage, pageWidth, pageHeight, options );
			else drawTextWatermark( ctx, text, pageWidth, pageHeight, options );
			$.CGPDFContextEndPage( ctx );
			$.CGPDFContextClose( ctx );
			tempFiles.push( tempPath );
			var tempDoc = $.PDFDocument.alloc.initWithURL( $.NSURL.fileURLWithPath( tempPath ) );
			if ( isNil( tempDoc ) ) throw new Error( 'Could not load watermarked page ' + ( p + 1 ) + '.' );
			tempDocs.push( tempDoc );
			newDoc.insertPageAtIndex( tempDoc.pageAtIndex( 0 ).copy, Number( newDoc.pageCount ) );
		}
		copyDocumentAttributes( doc, newDoc );
		copyOutline( doc, newDoc );
		writeDocument( newDoc, options.output, {} );
	}
	finally {
		for ( var t = 0; t < tempFiles.length; t++ ) removeIfExists( tempFiles[t] );
	}
	return JSON.stringify( {
		output : options.output,
		pages  : pages.map( function ( index ) { return index + 1; } ),
		type   : hasImage ? 'image' : 'text',
	} );
}
function run( argv ) {
	var action = argv[0];
	var input = argv[1];
	var options = JSON.parse( argv[2] || '{}' );
	if ( action === 'info' ) return actionInfo( input, options );
	if ( action === 'text' ) return actionText( input, options );
	if ( action === 'search' ) return actionSearch( input, options );
	if ( action === 'outline' ) return actionOutline( input, options );
	if ( action === 'metadata' ) return actionMetadata( input, options );
	if ( action === 'merge' ) return actionMerge( input, options );
	if ( action === 'split' ) return actionSplit( input, options );
	if ( action === 'rotate' ) return actionRotate( input, options );
	if ( action === 'extract' ) return actionExtract( input, options );
	if ( action === 'from-images' ) return actionFromImages( input, options );
	if ( action === 'optimize' ) return actionOptimize( input, options );
	if ( action === 'encrypt' ) return actionEncrypt( input, options );
	if ( action === 'decrypt' ) return actionDecrypt( input, options );
	if ( action === 'watermark' ) return actionWatermark( input, options );
	throw new Error( 'Unknown PDF action: ' + action );
}
`
