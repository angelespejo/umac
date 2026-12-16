const JXA_COMMON = `
ObjC.import('Foundation');
ObjC.import('Vision');
ObjC.import('CoreImage');
ObjC.import('AppKit');
function isNil( value ) {
	return !value || ( typeof value.isNil === 'function' && value.isNil() );
}
function loadCIImage( path ) {
	var image = $.CIImage.imageWithContentsOfURL( $.NSURL.fileURLWithPath( path ) );
	if ( isNil( image ) ) throw new Error( 'Could not load input image: ' + path );
	return image;
}
function imageDimensions( image ) {
	var extent = image.extent;
	return {
		width  : Math.round( Number( extent.size.width ) ),
		height : Math.round( Number( extent.size.height ) ),
	};
}
function createVisionHandler( image ) {
	return $.VNImageRequestHandler.alloc.initWithCIImageOptions( image, $({}) );
}
function performVisionRequests( handler, requests ) {
	var error = Ref();
	if ( !handler.performRequestsError( $( requests ), error ) )
		throw new Error( 'Vision request failed: ' + ( error[0] ? String( error[0] ) : 'unknown error' ) );
}
function stringValue( value ) {
	if ( isNil( value ) ) return null;
	var unwrapped = ObjC.unwrap( value );
	return typeof unwrapped === 'string' ? unwrapped : String( unwrapped );
}
function numberValue( value ) {
	if ( isNil( value ) ) return null;
	var parsed = Number( ObjC.unwrap( value ) );
	return isNaN( parsed ) ? null : parsed;
}
function normalizedBox( box ) {
	var x = Number( box.origin.x );
	var y = Number( box.origin.y );
	var width = Number( box.size.width );
	var height = Number( box.size.height );
	return { x: x, y: 1 - y - height, width: width, height: height };
}
function normalizedPoint( point ) {
	return { x: Number( point.x ), y: 1 - Number( point.y ) };
}
function writeCIImageAsPNG( image, path ) {
	var context = $.CIContext.context;
	var cgImage = context.createCGImageFromRect( image, image.extent );
	if ( isNil( cgImage ) ) throw new Error( 'Could not render output image' );
	var rep = $.NSBitmapImageRep.alloc.initWithCGImage( cgImage );
	var data = rep.representationUsingTypeProperties( $.NSBitmapImageFileTypePNG, $({}) );
	if ( isNil( data ) ) throw new Error( 'Could not encode PNG' );
	if ( !data.writeToURLAtomically( $.NSURL.fileURLWithPath( path ), true ) )
		throw new Error( 'Could not write output file: ' + path );
}
`

export const ANALYZE_SCRIPT = `${JXA_COMMON}
function faceLandmarks( face ) {
	var landmarks = face.landmarks;
	if ( isNil( landmarks ) ) return null;
	var names = [ 'faceContour', 'leftEye', 'rightEye', 'leftEyebrow', 'rightEyebrow', 'nose', 'noseCrest', 'medianLine', 'outerLips', 'innerLips', 'leftPupil', 'rightPupil' ];
	var regions = {};
	for ( var i = 0; i < names.length; i++ ) {
		var name = names[i];
		var region = landmarks[name];
		if ( !isNil( region ) ) regions[name] = Number( region.pointCount );
	}
	return { confidence: Number( landmarks.confidence ), regions: regions };
}
function poseJoint( observation, name ) {
	var error = Ref();
	var point = observation.recognizedPointForJointNameError( name, error );
	if ( isNil( point ) ) return null;
	return {
		x          : Number( point.location.x ),
		y          : 1 - Number( point.location.y ),
		confidence : Number( point.confidence ),
	};
}
function poseResults( results ) {
	var list = [];
	if ( isNil( results ) ) return list;
	for ( var i = 0; i < results.count; i++ ) {
		var observation = results.objectAtIndex( i );
		var names = observation.availableJointNames;
		var joints = {};
		if ( !isNil( names ) ) {
			for ( var j = 0; j < names.count; j++ ) {
				var key = stringValue( names.objectAtIndex( j ) );
				var joint = poseJoint( observation, names.objectAtIndex( j ) );
				if ( key && joint ) joints[key] = joint;
			}
		}
		list.push( { joints: joints } );
	}
	return list;
}
function run( argv ) {
	var inputPath = argv[0];
	var options = JSON.parse( argv[1] || '{}' );
	var image = loadCIImage( inputPath );
	var size = imageDimensions( image );
	var handler = createVisionHandler( image );
	var requests = [];
	var state = {};
	if ( options.ocr ) {
		var ocr = options.ocr === true ? {} : options.ocr;
		var textRequest = $.VNRecognizeTextRequest.alloc.init;
		if ( ocr.fast ) textRequest.setRecognitionLevel( 1 );
		textRequest.setUsesLanguageCorrection( ocr.correction !== false );
		if ( ocr.lang && ocr.lang.length ) textRequest.setRecognitionLanguages( $( ocr.lang ) );
		if ( ocr.customWords && ocr.customWords.length ) textRequest.setCustomWords( $( ocr.customWords ) );
		if ( typeof ocr.minHeight === 'number' ) textRequest.setMinimumTextHeight( ocr.minHeight );
		if ( ocr.autoLanguage ) textRequest.setAutomaticallyDetectsLanguage( true );
		state.ocr = textRequest;
		requests.push( textRequest );
	}
	if ( options.classify ) {
		var classifyRequest = $.VNClassifyImageRequest.alloc.init;
		state.classify = classifyRequest;
		requests.push( classifyRequest );
	}
	if ( options.faces ) {
		var faceOptions = options.faces === true ? {} : options.faces;
		var faceRequest = faceOptions.landmarks
			? $.VNDetectFaceLandmarksRequest.alloc.init
			: $.VNDetectFaceRectanglesRequest.alloc.init;
		state.faces = faceRequest;
		state.faceOptions = faceOptions;
		requests.push( faceRequest );
	}
	if ( options.humans ) {
		var humanRequest = $.VNDetectHumanRectanglesRequest.alloc.init;
		state.humans = humanRequest;
		requests.push( humanRequest );
	}
	if ( options.animals ) {
		var animalRequest = $.VNRecognizeAnimalsRequest.alloc.init;
		state.animals = animalRequest;
		requests.push( animalRequest );
	}
	if ( options.barcodes ) {
		var barcodeRequest = $.VNDetectBarcodesRequest.alloc.init;
		state.barcodes = barcodeRequest;
		requests.push( barcodeRequest );
	}
	if ( options.saliency ) {
		var saliencyRequest = $.VNGenerateAttentionBasedSaliencyImageRequest.alloc.init;
		state.saliency = saliencyRequest;
		requests.push( saliencyRequest );
	}
	if ( options.document ) {
		var documentRequest = $.VNDetectDocumentSegmentationRequest.alloc.init;
		state.document = documentRequest;
		requests.push( documentRequest );
	}
	if ( options.pose ) {
		var bodyRequest = $.VNDetectHumanBodyPoseRequest.alloc.init;
		var handRequest = $.VNDetectHumanHandPoseRequest.alloc.init;
		state.bodyPose = bodyRequest;
		state.handPose = handRequest;
		requests.push( bodyRequest );
		requests.push( handRequest );
	}
	if ( options.aesthetics ) {
		var aestheticsRequest = $.VNCalculateImageAestheticsScoresRequest.alloc.init;
		state.aesthetics = aestheticsRequest;
		requests.push( aestheticsRequest );
	}
	performVisionRequests( handler, requests );
	var result = { width: size.width, height: size.height };
	if ( state.ocr ) {
		var lines = [];
		for ( var i = 0; i < state.ocr.results.count; i++ ) {
			var observation = state.ocr.results.objectAtIndex( i );
			var candidates = observation.topCandidates( 1 );
			if ( isNil( candidates ) || candidates.count === 0 ) continue;
			var candidate = candidates.firstObject;
			lines.push( {
				text       : stringValue( candidate.string ),
				confidence : Number( candidate.confidence ),
				box        : normalizedBox( observation.boundingBox ),
			} );
		}
		result.ocr = { text: lines.map( function( line ) { return line.text; } ).join( '\\n' ), lines: lines };
	}
	if ( state.classify ) {
		var classifyOptions = options.classify === true ? {} : options.classify;
		var minConfidence = typeof classifyOptions.minConfidence === 'number' ? classifyOptions.minConfidence : 0;
		var top = typeof classifyOptions.top === 'number' ? classifyOptions.top : 10;
		var labels = [];
		for ( var i = 0; i < state.classify.results.count; i++ ) {
			var observation = state.classify.results.objectAtIndex( i );
			var confidence = Number( observation.confidence );
			if ( confidence >= minConfidence ) {
				labels.push( { label: stringValue( observation.identifier ), confidence: confidence } );
			}
		}
		labels.sort( function( a, b ) { return b.confidence - a.confidence; } );
		result.labels = labels.slice( 0, top );
	}
	if ( state.faces ) {
		var faces = [];
		var faceResults = state.faces.results;
		var qualityResults = null;
		if ( state.faceOptions.quality && faceResults.count > 0 ) {
			var qualityRequest = $.VNDetectFaceCaptureQualityRequest.alloc.init;
			qualityRequest.setInputFaceObservations( faceResults );
			performVisionRequests( handler, [ qualityRequest ] );
			qualityResults = qualityRequest.results;
		}
		for ( var i = 0; i < faceResults.count; i++ ) {
			var observation = faceResults.objectAtIndex( i );
			var face = {
				box        : normalizedBox( observation.boundingBox ),
				confidence : Number( observation.confidence ),
			};
			var roll = numberValue( observation.roll );
			var yaw = numberValue( observation.yaw );
			var pitch = numberValue( observation.pitch );
			if ( roll !== null ) face.roll = roll;
			if ( yaw !== null ) face.yaw = yaw;
			if ( pitch !== null ) face.pitch = pitch;
			if ( state.faceOptions.landmarks ) {
				var landmarks = faceLandmarks( observation );
				if ( landmarks ) face.landmarks = landmarks;
			}
			if ( qualityResults && qualityResults.count > i ) {
				var qualityFace = qualityResults.objectAtIndex( i );
				var quality = numberValue( qualityFace.faceCaptureQuality );
				if ( quality !== null ) face.quality = quality;
			}
			faces.push( face );
		}
		result.faces = faces;
	}
	if ( state.humans ) {
		var humans = [];
		for ( var i = 0; i < state.humans.results.count; i++ ) {
			var observation = state.humans.results.objectAtIndex( i );
			humans.push( {
				box        : normalizedBox( observation.boundingBox ),
				confidence : Number( observation.confidence ),
			} );
		}
		result.humans = humans;
	}
	if ( state.animals ) {
		var animals = [];
		for ( var i = 0; i < state.animals.results.count; i++ ) {
			var observation = state.animals.results.objectAtIndex( i );
			var labels = [];
			var observationLabels = observation.labels;
			if ( !isNil( observationLabels ) ) {
				for ( var j = 0; j < observationLabels.count; j++ ) {
					var label = observationLabels.objectAtIndex( j );
					labels.push( {
						label      : stringValue( label.identifier ),
						confidence : Number( label.confidence ),
					} );
				}
			}
			animals.push( {
				box        : normalizedBox( observation.boundingBox ),
				confidence : Number( observation.confidence ),
				labels     : labels,
			} );
		}
		result.animals = animals;
	}
	if ( state.barcodes ) {
		var barcodes = [];
		for ( var i = 0; i < state.barcodes.results.count; i++ ) {
			var observation = state.barcodes.results.objectAtIndex( i );
			barcodes.push( {
				box        : normalizedBox( observation.boundingBox ),
				confidence : Number( observation.confidence ),
				symbology  : stringValue( observation.symbology ),
				payload    : stringValue( observation.payloadStringValue ),
			} );
		}
		result.barcodes = barcodes;
	}
	if ( state.saliency ) {
		var saliency = [];
		var saliencyResults = state.saliency.results;
		if ( !isNil( saliencyResults ) && saliencyResults.count > 0 ) {
			var observation = saliencyResults.objectAtIndex( 0 );
			var objects = observation.salientObjects;
			if ( !isNil( objects ) ) {
				for ( var i = 0; i < objects.count; i++ ) {
					var object = objects.objectAtIndex( i );
					saliency.push( {
						box        : normalizedBox( object.boundingBox ),
						confidence : Number( object.confidence ),
					} );
				}
			}
		}
		result.saliency = saliency;
	}
	if ( state.document ) {
		var documents = [];
		for ( var i = 0; i < state.document.results.count; i++ ) {
			var observation = state.document.results.objectAtIndex( i );
			documents.push( {
				box        : normalizedBox( observation.boundingBox ),
				confidence : Number( observation.confidence ),
				corners    : {
					topLeft     : normalizedPoint( observation.topLeft ),
					topRight    : normalizedPoint( observation.topRight ),
					bottomRight : normalizedPoint( observation.bottomRight ),
					bottomLeft  : normalizedPoint( observation.bottomLeft ),
				},
			} );
		}
		result.documents = documents;
	}
	if ( state.bodyPose ) {
		result.poses = {
			body  : poseResults( state.bodyPose.results ),
			hands : poseResults( state.handPose.results ),
		};
	}
	if ( state.aesthetics ) {
		var aestheticsResults = state.aesthetics.results;
		if ( !isNil( aestheticsResults ) && aestheticsResults.count > 0 ) {
			var observation = aestheticsResults.objectAtIndex( 0 );
			result.aesthetics = {
				score     : Number( observation.overallScore ),
				isUtility : Boolean( observation.isUtility ),
			};
		}
		else {
			result.aesthetics = null;
		}
	}
	return JSON.stringify( result );
}
`

export const OCR_LANGUAGES_SCRIPT = `
ObjC.import('Foundation');
ObjC.import('Vision');
function run( argv ) {
	var fast = argv[0] === 'true';
	var request = $.VNRecognizeTextRequest.alloc.init;
	if ( fast ) request.setRecognitionLevel( 1 );
	var error = Ref();
	var languages = request.supportedRecognitionLanguagesAndReturnError( error );
	if ( !languages ) throw new Error( 'Could not get supported OCR languages' + ( error[0] ? ': ' + String( error[0] ) : '' ) );
	var result = [];
	for ( var i = 0; i < languages.count; i++ ) result.push( ObjC.unwrap( languages.objectAtIndex( i ) ) );
	return JSON.stringify( result );
}
`

export const METADATA_SCRIPT = `
ObjC.import('Foundation');
ObjC.import('ImageIO');
ObjC.import('CoreGraphics');
function isNil( value ) {
	return !value || ( typeof value.isNil === 'function' && value.isNil() );
}
function toJs( value ) {
	if ( isNil( value ) ) return null;
	try {
		if ( typeof value.objectForKey === 'function' && typeof value.allKeys !== 'undefined' ) {
			var keys = value.allKeys;
			var object = {};
			for ( var i = 0; i < Number( keys.count ); i++ ) {
				var key = keys.objectAtIndex( i );
				object[String( ObjC.unwrap( key ) )] = toJs( value.objectForKey( key ) );
			}
			return object;
		}
	}
	catch ( error ) {}
	try {
		if ( typeof value.objectAtIndex === 'function' && typeof value.count !== 'undefined' && typeof value.js !== 'string' ) {
			var array = [];
			for ( var j = 0; j < Number( value.count ); j++ ) array.push( toJs( value.objectAtIndex( j ) ) );
			return array;
		}
	}
	catch ( error ) {}
	try {
		if ( typeof value.base64EncodedStringWithOptions === 'function' ) return { dataBytes: Number( value.length ) };
	}
	catch ( error ) {}
	try {
		var unwrapped = ObjC.unwrap( value );
		if ( typeof unwrapped === 'string' ) return unwrapped.split( String.fromCharCode( 0 ) ).join( '' );
		return unwrapped;
	}
	catch ( error ) {
		return String( value );
	}
}
function run( argv ) {
	var url = $.NSURL.fileURLWithPath( argv[0] );
	var source = $.CGImageSourceCreateWithURL( url, $() );
	if ( !source ) throw new Error( 'Could not read image metadata: ' + argv[0] );
	var propsRef = $.CGImageSourceCopyPropertiesAtIndex( source, 0, $() );
	if ( !propsRef ) throw new Error( 'Could not read image metadata: ' + argv[0] );
	var type = ObjC.castRefToObject( $.CGImageSourceGetType( source ) );
	var props = ObjC.castRefToObject( propsRef );
	return JSON.stringify( {
		typeIdentifier : type && type.description ? type.description.js : null,
		props          : toJs( props ),
	} );
}
`

export const PALETTE_SCRIPT = `
ObjC.import('Foundation');
ObjC.import('AppKit');
function run( argv ) {
	var path = argv[0];
	var grid = Number( argv[1] || 40 );
	var image = $.NSImage.alloc.initWithContentsOfFile( path );
	if ( !image || ( typeof image.isNil === 'function' && image.isNil() ) )
		throw new Error( 'Could not load input image: ' + path );
	var rep = $.NSBitmapImageRep.alloc.initWithBitmapDataPlanesPixelsWidePixelsHighBitsPerSampleSamplesPerPixelHasAlphaIsPlanarColorSpaceNameBytesPerRowBitsPerPixel( null, grid, grid, 8, 4, true, false, $.NSDeviceRGBColorSpace, 0, 0 );
	if ( !rep ) throw new Error( 'Could not create palette sampler' );
	var context = $.NSGraphicsContext.graphicsContextWithBitmapImageRep( rep );
	$.NSGraphicsContext.setCurrentContext( context );
	context.imageInterpolation = 3;
	image.drawInRectFromRectOperationFraction( $.NSMakeRect( 0, 0, grid, grid ), $.NSZeroRect, $.NSCompositingOperationCopy, 1 );
	var pixels = [];
	for ( var y = 0; y < grid; y++ ) {
		for ( var x = 0; x < grid; x++ ) {
			var color = rep.colorAtXY( x, y );
			var srgb = color.colorUsingColorSpace( $.NSColorSpace.sRGBColorSpace );
			if ( !srgb ) srgb = color;
			pixels.push(
				Math.round( Number( srgb.redComponent ) * 255 ),
				Math.round( Number( srgb.greenComponent ) * 255 ),
				Math.round( Number( srgb.blueComponent ) * 255 ),
				Math.round( Number( srgb.alphaComponent ) * 255 )
			);
		}
	}
	return JSON.stringify( { grid: grid, pixels: pixels } );
}
`

export const FEATURE_PRINT_SCRIPT = `
ObjC.import('Foundation');
ObjC.import('Vision');
ObjC.import('CoreImage');
function isNil( value ) {
	return !value || ( typeof value.isNil === 'function' && value.isNil() );
}
function run( argv ) {
	var result = [];
	for ( var i = 0; i < argv.length; i++ ) {
		var image = $.CIImage.imageWithContentsOfURL( $.NSURL.fileURLWithPath( argv[i] ) );
		if ( isNil( image ) ) throw new Error( 'Could not load input image: ' + argv[i] );
		var handler = $.VNImageRequestHandler.alloc.initWithCIImageOptions( image, $({}) );
		var request = $.VNGenerateImageFeaturePrintRequest.alloc.init;
		var error = Ref();
		if ( !handler.performRequestsError( $([ request ]), error ) )
			throw new Error( 'Vision request failed: ' + ( error[0] ? String( error[0] ) : 'unknown error' ) );
		var observation = request.results.firstObject;
		if ( isNil( observation ) ) throw new Error( 'Could not compute image feature print: ' + argv[i] );
		result.push( {
			elementType : Number( observation.elementType ),
			count       : Number( observation.elementCount ),
			data        : observation.data.base64EncodedStringWithOptions( 0 ).js,
		} );
	}
	return JSON.stringify( result );
}
`

export const CROP_SCRIPT = `${JXA_COMMON}
function run( argv ) {
	var input = argv[0];
	var output = argv[1];
	var x = Number( argv[2] );
	var y = Number( argv[3] );
	var width = Number( argv[4] );
	var height = Number( argv[5] );
	var image = loadCIImage( input );
	var size = imageDimensions( image );
	var rect = $.CGRectMake( x, size.height - y - height, width, height );
	var filter = $.CIFilter.filterWithName( 'CICrop' );
	filter.setValueForKey( image, 'inputImage' );
	filter.setValueForKey( $.CIVector.vectorWithCGRect( rect ), 'inputRectangle' );
	writeCIImageAsPNG( filter.outputImage, output );
	return JSON.stringify( { width: width, height: height } );
}
`

export const STRIP_METADATA_SCRIPT = `${JXA_COMMON}
function run( argv ) {
	var image = loadCIImage( argv[0] );
	writeCIImageAsPNG( image, argv[1] );
	return JSON.stringify( { width: imageDimensions( image ).width, height: imageDimensions( image ).height } );
}
`

export const BLUR_FACES_SCRIPT = `${JXA_COMMON}
function run( argv ) {
	var input = argv[0];
	var output = argv[1];
	var options = JSON.parse( argv[2] || '{}' );
	var style = options.style === 'blur' ? 'blur' : 'pixelate';
	var strength = typeof options.strength === 'number' ? options.strength : ( style === 'blur' ? 24 : 16 );
	var margin = typeof options.margin === 'number' ? options.margin : 0.15;
	var source = loadCIImage( input );
	var size = imageDimensions( source );
	var handler = createVisionHandler( source );
	var request = $.VNDetectFaceRectanglesRequest.alloc.init;
	performVisionRequests( handler, [ request ] );
	var faces = request.results;
	var count = isNil( faces ) ? 0 : Number( faces.count );
	if ( count === 0 ) return JSON.stringify( { faces: 0, rendered: false } );
	var current = source;
	for ( var i = 0; i < count; i++ ) {
		var face = faces.objectAtIndex( i );
		var box = face.boundingBox;
		var bx = Number( box.origin.x );
		var by = Number( box.origin.y );
		var bw = Number( box.size.width );
		var bh = Number( box.size.height );
		var expandX = bw * margin;
		var expandY = bh * margin;
		var nx = Math.max( 0, bx - expandX );
		var ny = Math.max( 0, by - expandY );
		var nw = Math.min( 1 - nx, bw + expandX * 2 );
		var nh = Math.min( 1 - ny, bh + expandY * 2 );
		var cropRect = $.CGRectMake( nx * size.width, ny * size.height, nw * size.width, nh * size.height );
		var effect;
		if ( style === 'blur' ) {
			effect = $.CIFilter.filterWithName( 'CIGaussianBlur' );
			effect.setValueForKey( source, 'inputImage' );
			effect.setValueForKey( strength, 'inputRadius' );
		}
		else {
			effect = $.CIFilter.filterWithName( 'CIPixellate' );
			effect.setValueForKey( source, 'inputImage' );
			effect.setValueForKey( strength, 'inputScale' );
		}
		var crop = $.CIFilter.filterWithName( 'CICrop' );
		crop.setValueForKey( effect.outputImage, 'inputImage' );
		crop.setValueForKey( $.CIVector.vectorWithCGRect( cropRect ), 'inputRectangle' );
		var composite = $.CIFilter.filterWithName( 'CISourceOverCompositing' );
		composite.setValueForKey( crop.outputImage, 'inputImage' );
		composite.setValueForKey( current, 'inputBackgroundImage' );
		current = composite.outputImage;
	}
	writeCIImageAsPNG( current, output );
	return JSON.stringify( { faces: count, rendered: true } );
}
`

export const QR_SCRIPT = `
ObjC.import('Foundation');
ObjC.import('CoreImage');
ObjC.import('AppKit');
function isNil( value ) {
	return !value || ( typeof value.isNil === 'function' && value.isNil() );
}
function run( argv ) {
	var text = argv[0];
	var outputPath = argv[1];
	var options = JSON.parse( argv[2] || '{}' );
	var size = Number( options.size || 512 );
	var margin = typeof options.margin === 'number' ? options.margin : 4;
	var level = options.errorCorrection || 'M';
	var data = $( text ).dataUsingEncoding( $.NSUTF8StringEncoding );
	var generator = $.CIFilter.filterWithName( 'CIQRCodeGenerator' );
	generator.setValueForKey( data, 'inputMessage' );
	generator.setValueForKey( $( level ), 'inputCorrectionLevel' );
	var output = generator.outputImage;
	if ( isNil( output ) ) throw new Error( 'Could not generate QR code' );
	var extent = output.extent;
	var rawWidth = Math.round( Number( extent.size.width ) );
	var rawHeight = Math.round( Number( extent.size.height ) );
	var totalModules = rawWidth + 2 * margin;
	if ( totalModules > size )
		throw new Error( 'QR size is too small for the requested margin' );
	var scale = Math.floor( size / totalModules );
	if ( scale < 1 ) scale = 1;
	var drawSize = rawWidth * scale;
	var offset = Math.floor( ( size - drawSize ) / 2 );
	var context = $.CIContext.context;
	var cgImage = context.createCGImageFromRect( output, extent );
	if ( isNil( cgImage ) ) throw new Error( 'Could not render QR code' );
	var rawImage = $.NSImage.alloc.initWithCGImageSize( cgImage, $.NSMakeSize( rawWidth, rawHeight ) );
	var rep = $.NSBitmapImageRep.alloc.initWithBitmapDataPlanesPixelsWidePixelsHighBitsPerSampleSamplesPerPixelHasAlphaIsPlanarColorSpaceNameBytesPerRowBitsPerPixel( null, size, size, 8, 4, true, false, $.NSDeviceRGBColorSpace, 0, 0 );
	if ( isNil( rep ) ) throw new Error( 'Could not create QR canvas' );
	var graphicsContext = $.NSGraphicsContext.graphicsContextWithBitmapImageRep( rep );
	$.NSGraphicsContext.setCurrentContext( graphicsContext );
	graphicsContext.imageInterpolation = 1;
	$.NSColor.whiteColor.setFill;
	$.NSBezierPath.fillRect( $.NSMakeRect( 0, 0, size, size ) );
	rawImage.drawInRectFromRectOperationFraction( $.NSMakeRect( offset, offset, drawSize, drawSize ), $.NSZeroRect, $.NSCompositingOperationCopy, 1 );
	var png = rep.representationUsingTypeProperties( $.NSBitmapImageFileTypePNG, $({}) );
	if ( isNil( png ) ) throw new Error( 'Could not encode QR code' );
	if ( !png.writeToURLAtomically( $.NSURL.fileURLWithPath( outputPath ), true ) )
		throw new Error( 'Could not write output file: ' + outputPath );
	return JSON.stringify( { width: size, height: size, rawSize: rawWidth } );
}
`
